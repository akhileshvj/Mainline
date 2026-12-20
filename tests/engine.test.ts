import { describe, expect, it } from 'vitest'
import { MinHeap } from '../src/engine/heap'
import { LRU } from '../src/engine/lru'
import { BloomFilter, HashRing, moduloLookup } from '../src/engine/hash'
import { Simulation, rng, summarise } from '../src/engine/sim'
import { SPECS, type Design } from '../src/engine/types'

describe('heap', () => {
  it('matches a sorted array on random input', () => {
    const r = rng(1)
    const h = new MinHeap<number>()
    const values = Array.from({ length: 2000 }, () => Math.floor(r() * 500))
    values.forEach((v) => h.push(v, v))
    expect(values.map(() => h.pop())).toEqual([...values].sort((a, b) => a - b))
    expect(h.pop()).toBeUndefined()
  })
  it('keeps insertion order for equal keys', () => {
    const h = new MinHeap<number>()
    for (let i = 0; i < 50; i++) h.push(1, i)
    expect(Array.from({ length: 50 }, () => h.pop())).toEqual(Array.from({ length: 50 }, (_, i) => i))
  })
})

describe('LRU', () => {
  it('matches a simple model on random operations', () => {
    const r = rng(2)
    const c = new LRU<number, number>(5)
    let model: number[] = []
    for (let i = 0; i < 5000; i++) {
      const k = Math.floor(r() * 12)
      if (r() < 0.5) {
        expect(c.get(k) !== undefined).toBe(model.includes(k))
        if (model.includes(k)) model = [k, ...model.filter((x) => x !== k)]
      } else {
        c.set(k, i)
        model = [k, ...model.filter((x) => x !== k)].slice(0, 5)
      }
      expect(c.keys()).toEqual(model)
    }
  })
})

describe('hashing', () => {
  const keys = Array.from({ length: 5000 }, (_, i) => `key-${i}`)
  it('a ring moves about 1/5 of keys when a fifth server joins, and modulo moves about 4/5', () => {
    const four = ['a', 'b', 'c', 'd']
    const five = [...four, 'e']
    const before = new HashRing(four, 200)
    const after = new HashRing(five, 200)
    const moved = keys.filter((k) => before.lookup(k) !== after.lookup(k))
    expect(moved.every((k) => after.lookup(k) === 'e')).toBe(true)
    expect(moved.length / keys.length).toBeGreaterThan(0.12)
    expect(moved.length / keys.length).toBeLessThan(0.28)
    const modulo = keys.filter((k) => moduloLookup(four, k) !== moduloLookup(five, k)).length / keys.length
    expect(modulo).toBeGreaterThan(0.75)
  })
  it('a Bloom filter never forgets an added word', () => {
    const b = new BloomFilter(64, 3)
    keys.slice(0, 20).forEach((k) => b.add(k))
    expect(keys.slice(0, 20).every((k) => b.mightContain(k))).toBe(true)
  })
})

describe('simulation', () => {
  const simple: Design = {
    nodes: [{ id: 'u', type: 'client', x: 0, y: 0 }, { id: 's', type: 'server', x: 0, y: 0 }, { id: 'd', type: 'db', x: 0, y: 0 }],
    edges: [{ from: 'u', to: 's' }, { from: 's', to: 'd' }],
  }
  const run = (rate: number, step = 1000) => {
    const sim = new Simulation(simple, { rate: () => rate })
    for (let t = step; t <= 20000; t += step) sim.advanceTo(t)
    sim.advanceTo(20000)
    return sim
  }
  it('gives the same result whatever the frame rate', () => {
    expect(run(120, 16).outcomes).toEqual(run(120, 1000).outcomes)
  })
  it('tops out near the capacity predicted by slots / service time', () => {
    const done = run(400).outcomes.filter((o) => !o.fail || o.fail.code === 'slow').length / 20
    const predicted = (SPECS.server.slots * 1000) / (SPECS.server.serviceMs + SPECS.db.serviceMs + 1)
    expect(Math.abs(done - predicted) / predicted).toBeLessThan(0.05)
  })
  it('barely waits under light load', () => {
    const s = summarise(run(20).outcomes)
    expect(s.success).toBe(1)
    expect(s.p50).toBeGreaterThan(40)
    expect(s.p50).toBeLessThan(65)
  })
  it('fails while a server is dead and recovers when it returns', () => {
    const sim = new Simulation(simple, { rate: () => 50 })
    sim.at(5000, () => sim.kill('s'))
    sim.at(10000, () => sim.revive('s'))
    sim.advanceTo(15000)
    const between = (a: number, b: number) => sim.outcomes.filter((o) => o.t > a && o.t < b)
    expect(between(5100, 9900).every((o) => o.fail?.code === 'down')).toBe(true)
    expect(between(10500, 15000).every((o) => !o.fail)).toBe(true)
  })
  it('never loses a queued job when a worker dies', () => {
    const d: Design = {
      nodes: ['client', 'server', 'queue', 'worker', 'db'].map((type) => ({ id: type, type: type as never, x: 0, y: 0 })),
      edges: [{ from: 'client', to: 'server' }, { from: 'server', to: 'queue' }, { from: 'queue', to: 'worker' }, { from: 'worker', to: 'db' }],
    }
    let on = true
    const sim = new Simulation(d, { rate: () => (on ? 80 : 0) })
    sim.advanceTo(3000)
    sim.kill('worker')
    sim.advanceTo(5000)
    const accepted = () => sim.outcomes.filter((o) => !o.fail).length
    expect(sim.backlog()).toBeGreaterThan(100)
    on = false
    sim.revive('worker')
    sim.advanceTo(20000)
    expect(sim.backlog()).toBe(0)
    expect(accepted()).toBe(sim.outcomes.length)
  })
})
