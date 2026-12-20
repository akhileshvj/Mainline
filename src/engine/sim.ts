import { MinHeap } from './heap'
import { LRU } from './lru'
import { SPECS, type Design, type NodeType, type Specs } from './types'

export const TIMEOUT_MS = 1000
const NETWORK_MS = 1
const HEALTH_CHECK_MS = 1000
const KEYS = 2000
const CACHE_ITEMS = 300
const USER_RATE = 10
const USER_BURST = 20

export type FailCode = 'down' | 'full' | 'limited' | 'unconnected' | 'slow'
export interface Failure { code: FailCode; at: NodeType }
type Done = (fail: Failure | null) => void

interface Request { id: number; key: number; user: number; abusive: boolean; start: number }
interface Job { settled: boolean; active: boolean; start: () => void; done: Done }

interface Station {
  id: string
  type: NodeType
  alive: boolean
  knownDead: boolean // what the load balancer believes, which lags behind the truth
  active: number
  running: Set<Job>
  waiting: Job[]
  backlog: Request[]
  out: Station[]
  turn: Partial<Record<NodeType, number>>
  cache: LRU<number, true> | null
  buckets: Map<number, { tokens: number; at: number }>
  hits: number
  misses: number
}

export interface Outcome { t: number; latency: number; fail: Failure | null; abusive: boolean }
export interface StationView { id: string; alive: boolean; load: number; active: number; waiting: number; hitRate: number | null }

export interface Traffic {
  rate: (tMs: number) => number        // normal requests per second
  abuse?: (tMs: number) => number      // requests per second from one misbehaving user
}

export function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Zipf popularity: item 1 is requested twice as often as item 2, three times as often as item 3... */
const POPULARITY = (() => {
  const cumulative = new Float64Array(KEYS)
  let sum = 0
  for (let i = 0; i < KEYS; i++) cumulative[i] = sum += 1 / (i + 1)
  return cumulative.map((v) => v / sum)
})()

/** Discrete-event simulation: nothing happens between events, so time jumps from one to the next. */
export class Simulation {
  now = 0
  outcomes: Outcome[] = []
  processed = 0
  onHop: ((from: string, to: string, abusive: boolean) => void) | null = null
  private events = new MinHeap<() => void>()
  private stations = new Map<string, Station>()
  private random: () => number
  private nextId = 0

  constructor(design: Design, private traffic: Traffic, private specs: Specs = SPECS, seed = 7) {
    this.random = rng(seed)
    this.setDesign(design)
    this.scheduleArrival(false)
    if (traffic.abuse) this.scheduleArrival(true)
  }

  /** Applies an edited design without restarting: surviving parts keep their state. */
  setDesign(design: Design) {
    const ids = new Set(design.nodes.map((n) => n.id))
    for (const s of [...this.stations.values()]) {
      if (!ids.has(s.id)) { this.kill(s.id); this.stations.delete(s.id) }
    }
    for (const n of design.nodes) {
      if (this.stations.has(n.id)) continue
      this.stations.set(n.id, {
        id: n.id, type: n.type, alive: true, knownDead: false, active: 0, running: new Set(), waiting: [],
        backlog: [], out: [], turn: {}, cache: n.type === 'cache' ? new LRU(CACHE_ITEMS) : null,
        buckets: new Map(), hits: 0, misses: 0,
      })
    }
    for (const s of this.stations.values()) s.out = []
    for (const e of design.edges) {
      const a = this.stations.get(e.from)
      const b = this.stations.get(e.to)
      if (a && b) a.out.push(b)
    }
    for (const s of this.stations.values()) if (s.type === 'queue') this.drain(s)
  }

  at(t: number, fn: () => void) { this.events.push(Math.max(t, this.now), fn) }
  private after(ms: number, fn: () => void) { this.events.push(this.now + ms, fn) }

  advanceTo(t: number) {
    for (let key = this.events.peekKey(); key !== undefined && key <= t; key = this.events.peekKey()) {
      this.now = key
      this.processed++
      this.events.pop()!()
    }
    this.now = t
  }

  kill(id: string) {
    const s = this.stations.get(id)
    if (!s || !s.alive) return
    s.alive = false
    const lost = [...s.running, ...s.waiting]
    s.waiting = []
    s.cache?.clear()
    for (const job of lost) this.settle(s, job, { code: 'down', at: s.type })
    this.after(HEALTH_CHECK_MS, () => { if (!s.alive) s.knownDead = true })
  }

  revive(id: string) {
    const s = this.stations.get(id)
    if (!s || s.alive) return
    s.alive = true
    this.after(HEALTH_CHECK_MS, () => { if (s.alive) s.knownDead = false })
    if (s.type === 'queue') this.drain(s)
    if (s.type === 'worker') this.drainInto(s)
  }

  firstAlive(type: NodeType) { return [...this.stations.values()].find((s) => s.type === type && s.alive)?.id }
  backlog() { let n = 0; for (const s of this.stations.values()) n += s.backlog.length; return n }

  view(): StationView[] {
    return [...this.stations.values()].map((s) => {
      const spec = this.specs[s.type]
      const waiting = s.type === 'queue' ? s.backlog.length : s.waiting.length
      const load = Number.isFinite(spec.slots)
        ? s.active / spec.slots + (spec.queueLimit ? waiting / spec.queueLimit : 0)
        : s.type === 'queue' ? waiting / 500 : 0
      const seen = s.hits + s.misses
      return { id: s.id, alive: s.alive, load, active: s.active, waiting, hitRate: s.cache && seen ? s.hits / seen : null }
    })
  }

  // ---- traffic ----

  private scheduleArrival(abusive: boolean) {
    const rate = (abusive ? this.traffic.abuse! : this.traffic.rate)(this.now)
    if (rate <= 0) { this.after(100, () => this.scheduleArrival(abusive)); return }
    // Random gaps (a Poisson process), re-checked every 100 ms so traffic changes take effect quickly.
    const gap = (-Math.log(1 - this.random()) / rate) * 1000
    if (gap > 100) { this.after(100, () => this.scheduleArrival(abusive)); return }
    this.after(gap, () => {
      this.arrive(abusive)
      this.scheduleArrival(abusive)
    })
  }

  private arrive(abusive: boolean) {
    const req: Request = {
      id: this.nextId++, key: this.pickKey(), start: this.now, abusive,
      user: abusive ? 0 : 1 + Math.floor(this.random() * 500),
    }
    const finish: Done = (fail) => {
      const latency = this.now - req.start
      if (!fail && latency > TIMEOUT_MS) fail = { code: 'slow', at: 'client' }
      this.outcomes.push({ t: this.now, latency, fail, abusive })
    }
    for (const s of this.stations.values()) {
      if (s.type !== 'client') continue
      if (!s.out[0]) finish({ code: 'unconnected', at: 'client' })
      else this.call(s, s.out[0], req, finish)
      return
    }
  }

  private pickKey() {
    const r = this.random()
    let lo = 0
    let hi = KEYS - 1
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (POPULARITY[mid] < r) lo = mid + 1; else hi = mid
    }
    return lo
  }

  // ---- moving a request through the system ----

  private call(from: Station, to: Station, req: Request, done: Done) {
    this.onHop?.(from.id, to.id, req.abusive)
    this.after(NETWORK_MS, () => this.enter(to, (job) => this.handle(to, req, job), done))
  }

  /** Takes a free slot, waits in line, or is refused. */
  private enter(s: Station, work: (job: Job) => void, done: Done) {
    if (!s.alive) { done({ code: 'down', at: s.type }); return }
    const spec = this.specs[s.type]
    const job: Job = { settled: false, active: false, start: () => work(job), done }
    if (s.active < spec.slots) this.begin(s, job)
    else if (s.waiting.length < spec.queueLimit) s.waiting.push(job)
    else done({ code: 'full', at: s.type })
  }

  private begin(s: Station, job: Job) {
    job.active = true
    s.active++
    s.running.add(job)
    job.start()
  }

  private settle(s: Station, job: Job, fail: Failure | null) {
    if (job.settled) return
    job.settled = true
    if (job.active) { s.active--; s.running.delete(job) }
    job.done(fail)
    const limit = this.specs[s.type].slots
    while (s.alive && s.waiting.length && s.active < limit) this.begin(s, s.waiting.shift()!)
    if (s.type === 'worker') this.drainInto(s)
  }

  private serviceTime(s: Station) { return this.specs[s.type].serviceMs * (0.5 + this.random()) }

  private handle(s: Station, req: Request, job: Job) {
    const finish: Done = (fail) => this.settle(s, job, fail)
    switch (s.type) {
      case 'limiter': {
        if (!this.takeToken(s, req.user)) return finish({ code: 'limited', at: 'limiter' })
        const next = s.out[0]
        return next ? this.call(s, next, req, finish) : finish({ code: 'unconnected', at: 'limiter' })
      }
      case 'lb': {
        const next = this.pick(s, 'server', (t) => !t.knownDead)
        return next ? this.call(s, next, req, finish) : finish({ code: 'unconnected', at: 'lb' })
      }
      case 'server':
      case 'worker':
        return this.after(this.serviceTime(s), () => { if (!job.settled) this.fetch(s, req, finish) })
      case 'cache':
        return this.after(this.serviceTime(s), () => {
          if (job.settled) return
          if (s.cache!.get(req.key)) { s.hits++; return finish(null) }
          s.misses++
          const db = this.pick(s, 'db')
          if (!db) return finish({ code: 'unconnected', at: 'cache' })
          this.call(s, db, req, (fail) => {
            if (!fail && s.alive) s.cache!.set(req.key, true)
            finish(fail)
          })
        })
      case 'queue':
        if (s.backlog.length >= this.specs.queue.queueLimit) return finish({ code: 'full', at: 'queue' })
        s.backlog.push(req)
        finish(null)
        return this.drain(s)
      case 'db':
        return this.after(this.serviceTime(s), () => finish(null))
    }
  }

  /** How a server or worker gets its data: hand off to a queue, else try the cache, else the database. */
  private fetch(s: Station, req: Request, done: Done) {
    const queue = this.pick(s, 'queue')
    if (queue) return this.call(s, queue, req, done)
    const cache = this.pick(s, 'cache')
    const fromDb = (after?: () => void) => {
      const db = this.pick(s, 'db')
      if (!db) return done({ code: 'unconnected', at: s.type })
      this.call(s, db, req, (fail) => { if (!fail) after?.(); done(fail) })
    }
    if (!cache) return fromDb()
    this.call(s, cache, req, (fail) => {
      if (!fail) return done(null)
      const canFallBack = s.out.some((t) => t.type === 'db')
      if (!canFallBack || (fail.at === 'db')) return done(fail)
      fromDb(() => { if (cache.alive) cache.cache!.set(req.key, true) })
    })
  }

  /** Round robin over connected parts of one type. */
  private pick(s: Station, type: NodeType, ok: (t: Station) => boolean = () => true): Station | undefined {
    const options = s.out.filter((t) => t.type === type && ok(t))
    if (!options.length) return undefined
    const turn = s.turn[type] ?? 0
    s.turn[type] = turn + 1
    return options[turn % options.length]
  }

  /** Token bucket per user: tokens refill steadily, each request spends one. */
  private takeToken(s: Station, user: number) {
    const b = s.buckets.get(user) ?? { tokens: USER_BURST, at: this.now }
    b.tokens = Math.min(USER_BURST, b.tokens + ((this.now - b.at) / 1000) * USER_RATE)
    b.at = this.now
    s.buckets.set(user, b)
    if (b.tokens < 1) return false
    b.tokens--
    return true
  }

  private drain(queue: Station) {
    if (!queue.alive) return
    while (queue.backlog.length) {
      const worker = this.pick(queue, 'worker', (w) => w.alive && w.active < this.specs.worker.slots)
      if (!worker) return
      const req = queue.backlog.shift()!
      this.onHop?.(queue.id, worker.id, false)
      this.enter(worker, (job) => this.handle(worker, req, job), (fail) => {
        // A failed job goes back on the queue, so work is never lost.
        if (fail) this.after(200, () => { queue.backlog.push(req); this.drain(queue) })
      })
    }
  }

  private drainInto(worker: Station) {
    for (const q of this.stations.values()) if (q.type === 'queue' && q.out.includes(worker)) this.drain(q)
  }
}

export interface Summary { total: number; success: number; p50: number; p95: number; failures: { failure: Failure; count: number }[] }

/** Summarises well-behaved traffic only. Turning abusers away is not a failure. */
export function summarise(outcomes: Outcome[]): Summary {
  const good = outcomes.filter((o) => !o.abusive)
  const latencies = good.filter((o) => !o.fail).map((o) => o.latency).sort((a, b) => a - b)
  const at = (q: number) => latencies[Math.min(latencies.length - 1, Math.floor(q * latencies.length))] ?? 0
  const counts = new Map<string, { failure: Failure; count: number }>()
  for (const o of good) {
    if (!o.fail) continue
    const id = `${o.fail.code}:${o.fail.at}`
    const entry = counts.get(id) ?? { failure: o.fail, count: 0 }
    entry.count++
    counts.set(id, entry)
  }
  return {
    total: good.length, success: good.length ? latencies.length / good.length : 0, p50: at(0.5), p95: at(0.95),
    failures: [...counts.values()].sort((a, b) => b.count - a.count),
  }
}
