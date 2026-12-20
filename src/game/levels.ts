import { Simulation, summarise, type Summary, type Traffic } from '../engine/sim'
import type { CodeLab } from '../engine/code'
import { PATTERN_LEVELS } from './patterns'
import { DISTRIBUTED_LEVELS } from './distributed'
import { SPECS, designCost, type Design, type NodeType, type Specs } from '../engine/types'

export interface Question { ask: string; options: string[]; answer: number; why: string }

export interface SimLab {
  kind: 'sim'
  task: string
  start: Design
  parts: NodeType[]
  specs?: Specs
  traffic: Traffic
  liveRate: number
  seconds: number
  killAt?: { second: number; type: NodeType }
  goal: { success: number; p95: number; budget: number; maxBacklog?: number }
  /** Spending this much or less earns the thrift star. */
  thrifty: number
  hint: string
}
export interface WidgetLab { kind: 'lru' | 'ring' | 'bloom' | 'pubsub' | 'log' | 'index' | 'quorum' | 'shard'; task: string }
/** Cards appear one at a time, and the player picks the pile each belongs to. */
export interface SortLab { kind: 'sort'; task: string; piles: string[]; cards: { text: string; pile: number; why: string }[] }

export interface Level {
  id: string
  line: string
  station: string
  concept: string
  /** One-line description used by the arcade. */
  clue: string
  /** Stops that must be passed first. By default: the previous stop on the same line. */
  needs?: string[]
  story: string
  ideas: { term: string; text: string }[]
  realWorld: string
  lab: SimLab | WidgetLab | SortLab | CodeLab
  quiz: Question[]
}

export const LINES = [
  { id: 'objects', name: 'Building objects', color: '#86198f' },
  { id: 'behaviour', name: 'Changing behaviour', color: '#be185d' },
  { id: 'foundations', name: 'Foundations', color: '#1d4ed8' },
  { id: 'speed', name: 'Fast reads', color: '#0f8a5f' },
  { id: 'data', name: 'Data at scale', color: '#0e7490' },
  { id: 'messages', name: 'Messages', color: '#a16207' },
  { id: 'pressure', name: 'Under pressure', color: '#c2410c' },
  { id: 'terminus', name: 'Final exam', color: '#334155' },
]

/** Ideas for later, shown on the map so the gaps are visible. */
export const PLANNED = ['Leader election', 'Search indexes', 'Nearby search', 'Feeds and fan-out', 'Safe deployments', 'SLOs and error budgets']

const client = { id: 'users', type: 'client' as const, x: 80, y: 260 }
const steady = (n: number) => () => n
const slowDb: Specs = { ...SPECS, db: { ...SPECS.db, serviceMs: 100, queueLimit: 60, about: 'Building a report takes about 100 ms here, 10 at a time.' } }

const SYSTEM_LEVELS: Level[] = [
  {
    id: 'first-request', line: 'foundations', station: 'First request', concept: 'What happens when someone taps a button',
    clue: 'The path a tap takes: app server, then database, then back again.',
    story: 'Your app has launched and nothing is plugged in. Users are tapping, and every tap fails because their requests have nowhere to go.',
    ideas: [
      { term: 'Request', text: 'One question from a user that needs an answer, such as "show my profile".' },
      { term: 'App server', text: 'Runs your code. It can only work on a limited number of requests at once, so extra ones wait in line.' },
      { term: 'Database', text: 'Keeps the data safe. The app server holds its place in line while it waits for the database to reply.' },
    ],
    realWorld: 'Many useful products run for years on one server and one database. Start here, and add parts only when you can name the problem they solve.',
    lab: {
      kind: 'sim', task: 'Connect users to an app server, and the server to a database. Then run the test.',
      start: { nodes: [client, { id: 'app1', type: 'server', x: 420, y: 260 }], edges: [] },
      parts: ['server', 'db'], traffic: { rate: steady(60) }, liveRate: 60, seconds: 12,
      goal: { success: 0.99, p95: 200, budget: 250 }, thrifty: 200,
      hint: 'Add a database. Then drag from the dot on the right edge of Users to the server, and from the server to the database.',
    },
    quiz: [
      { ask: 'An app server handles 8 requests at once, and each takes 50 ms. Roughly how many can it finish per second?', options: ['50', '160', '400', '8,000'], answer: 1, why: 'Each slot finishes 1000 / 50 = 20 requests a second. Eight slots give 8 x 20 = 160.' },
      { ask: 'The database becomes slower. What happens to the app server?', options: ['Nothing, they are separate machines', 'Its slots stay busy longer, so it handles fewer requests', 'It skips the database'], answer: 1, why: 'A request holds its slot until the database replies. Slow dependencies use up capacity everywhere above them.' },
    ],
  },
  {
    id: 'more-servers', line: 'foundations', station: 'Side by side', concept: 'Horizontal scaling and load balancers',
    clue: 'Traffic outgrew one machine, so share it between several identical ones.',
    story: 'A popular blog linked to you. Traffic is now 350 requests a second, and your one server can finish about 150.',
    ideas: [
      { term: 'Scale up', text: 'Buy a bigger machine. It is simple, but there is a limit to the size, and it is still one machine.' },
      { term: 'Scale out', text: 'Run several identical machines. You can keep adding more, as long as no server keeps private data that the others need.' },
      { term: 'Load balancer', text: 'One front door that shares requests between servers. The simplest method is to take turns, called round robin.' },
    ],
    realWorld: 'This works because the servers are stateless. If one stored login sessions in its own memory, users would seem to be logged out whenever they reached another.',
    lab: {
      kind: 'sim', task: 'Handle 350 requests a second without turning people away.',
      start: {
        nodes: [client, { id: 'app1', type: 'server', x: 480, y: 260 }, { id: 'db1', type: 'db', x: 780, y: 260 }],
        edges: [{ from: 'users', to: 'app1' }, { from: 'app1', to: 'db1' }],
      },
      parts: ['lb', 'server', 'db'], traffic: { rate: steady(350) }, liveRate: 350, seconds: 15,
      goal: { success: 0.99, p95: 250, budget: 450 }, thrifty: 330,
      hint: 'Put a load balancer between the users and your servers. Work out 350 / 150 and round up.',
    },
    quiz: [
      { ask: 'You double the app servers, but the site is no faster. What is the most likely reason?', options: ['Load balancers are always slow', 'Something they share, such as the database, is the real limit', 'Servers need time to warm up'], answer: 1, why: 'Adding capacity only helps at the bottleneck. Find the busiest part before you spend money.' },
      { ask: 'Which of these makes scaling out difficult?', options: ['Keeping user sessions in one server\'s memory', 'Keeping user sessions in a shared store', 'Having no sessions'], answer: 0, why: 'If the state lives on one server, only that server can answer that user.' },
    ],
  },
  {
    id: 'one-goes-down', line: 'foundations', station: 'One goes down', concept: 'Redundancy and spare capacity',
    clue: 'Run one more server than you need, so losing one is not a crisis.',
    story: 'Servers fail. During this test, one of yours will be switched off without warning. Your users should barely notice.',
    ideas: [
      { term: 'Single point of failure', text: 'Any part that takes everything down with it when it stops.' },
      { term: 'Health check', text: 'The load balancer keeps asking "are you alive?". It takes a moment to notice a dead server, and requests sent there meanwhile fail.' },
      { term: 'N+1', text: 'If you need N servers for your traffic, run one more. The others can then carry the load after a failure.' },
    ],
    realWorld: 'Teams also practise this. Netflix built a tool called Chaos Monkey that switches off its own servers at random, so that surviving a failure is routine.',
    lab: {
      kind: 'sim', task: 'Serve 330 requests a second, and survive losing a server 5 seconds in.',
      start: {
        nodes: [client, { id: 'lb1', type: 'lb', x: 290, y: 260 }, { id: 'app1', type: 'server', x: 510, y: 150 }, { id: 'app2', type: 'server', x: 510, y: 370 }, { id: 'db1', type: 'db', x: 790, y: 260 }],
        edges: [{ from: 'users', to: 'lb1' }, { from: 'lb1', to: 'app1' }, { from: 'lb1', to: 'app2' }, { from: 'app1', to: 'db1' }, { from: 'app2', to: 'db1' }],
      },
      parts: ['lb', 'server', 'db'], traffic: { rate: steady(330) }, liveRate: 330, seconds: 20, killAt: { second: 5, type: 'server' },
      goal: { success: 0.98, p95: 250, budget: 480 }, thrifty: 380,
      hint: 'You need enough servers for 330 requests a second after one has gone.',
    },
    quiz: [
      { ask: 'Three servers each run at 90% load, and one fails. What happens next?', options: ['The other two run at 95%', 'The other two need 135% of their capacity, so they fail too', 'The load balancer adds capacity'], answer: 1, why: 'The work of three lands on two: 270% / 2 = 135% each. This is called a cascading failure.' },
      { ask: 'What is still a single point of failure in this design?', options: ['The database', 'Each app server', 'Nothing'], answer: 0, why: 'There is only one database. Real systems keep replicas ready to take over. The load balancer needs a partner too.' },
    ],
  },
  {
    id: 'remember-it', line: 'speed', station: 'Remember it', concept: 'Caching',
    clue: 'Keep recent answers close by, so the database is asked less often.',
    story: 'Traffic is up to 900 requests a second, and the database can answer about 500. A second database would break the budget, but most people are asking for the same few things.',
    ideas: [
      { term: 'Cache', text: 'A small, fast store for recent answers. A hit returns in about a millisecond. A miss still goes to the database.' },
      { term: 'Hit rate', text: 'The share of requests the cache answers. At 70%, the database sees only 30% of the traffic.' },
      { term: 'Uneven popularity', text: 'A few items get most of the requests. That is why a cache holding 15% of the items can answer most questions.' },
    ],
    realWorld: 'The difficult part is stale data. When something changes, the cached copy is wrong until it expires or is deleted. Decide how old an answer may be before you add a cache.',
    lab: {
      kind: 'sim', task: 'Serve 900 requests a second without buying a second database.',
      start: {
        nodes: [
          client, { id: 'lb1', type: 'lb', x: 260, y: 260 },
          { id: 'app1', type: 'server', x: 450, y: 80 }, { id: 'app2', type: 'server', x: 450, y: 200 },
          { id: 'app3', type: 'server', x: 450, y: 320 }, { id: 'app4', type: 'server', x: 450, y: 440 }, { id: 'db1', type: 'db', x: 830, y: 260 },
        ],
        edges: [
          { from: 'users', to: 'lb1' }, ...['app1', 'app2', 'app3', 'app4'].flatMap((a) => [{ from: 'lb1', to: a }, { from: a, to: 'db1' }]),
        ],
      },
      parts: ['lb', 'server', 'cache', 'db'], traffic: { rate: steady(900) }, liveRate: 900, seconds: 15,
      goal: { success: 0.98, p95: 250, budget: 600 }, thrifty: 490,
      hint: 'Connect each server to a cache, and the cache to the database. Faster answers free up server slots, but you still need another server.',
    },
    quiz: [
      { ask: 'The hit rate rises from 90% to 95%. What happens to database traffic?', options: ['It falls by 5%', 'It halves', 'It stays the same'], answer: 1, why: 'Misses drop from 10% to 5% of requests, which is half. Small gains matter a lot at high hit rates.' },
      { ask: 'Your cache restarts empty at peak time. What is the danger?', options: ['Users see old data', 'Every request hits the database at once', 'The cache loses your only copy'], answer: 1, why: 'A cold cache misses everything. If the database depended on that protection, it can be overwhelmed.' },
    ],
  },
  {
    id: 'make-room', line: 'speed', station: 'Make room', concept: 'Cache eviction',
    clue: 'The fast store is full. Decide what to throw away.',
    story: 'This cache holds only four items. Each time something new arrives, one item has to go. For this stop, you are the cache.',
    ideas: [
      { term: 'Eviction', text: 'Choosing what to throw away when the cache is full.' },
      { term: 'Least recently used (LRU)', text: 'Throw away the item that has gone longest without being requested. Recent use is a good guess at future use.' },
      { term: 'How it is built', text: 'A hash map finds an item instantly, and a linked list keeps the order. Both reading and evicting take constant time.' },
    ],
    realWorld: 'LRU has a weakness: one big scan through old items pushes out everything popular. Least frequently used (LFU) resists that, but is slower to forget yesterday\'s favourites.',
    lab: { kind: 'lru', task: 'Make 5 correct LRU evictions in a row.' },
    quiz: [
      { ask: 'A cache of 3 sees A, B, C, A, D. What does LRU evict when D arrives?', options: ['A', 'B', 'C'], answer: 1, why: 'A was used again after B and C, so B has waited the longest.' },
      { ask: 'Why use a doubly linked list as well as a hash map?', options: ['It moves any item to the front in constant time', 'It uses less memory', 'It sorts the keys'], answer: 0, why: 'The map finds the node. With links both ways, it can be unhooked and moved without scanning the list.' },
    ],
  },
  {
    id: 'the-ring', line: 'speed', station: 'The ring', concept: 'Consistent hashing',
    clue: 'Add a server without moving almost every key.',
    story: 'One cache is no longer enough, so items are spread over several. Then you add one more, and suddenly almost nothing is where you look for it.',
    ideas: [
      { term: 'Modulo', text: 'server = hash(key) % number of servers. It is even and simple, but changing the number of servers moves most keys.' },
      { term: 'Hash ring', text: 'Place servers and keys on a circle. Each key belongs to the next server clockwise, so a new server only takes keys from one neighbour.' },
      { term: 'Virtual nodes', text: 'Give each server many points on the ring. This evens out the load, and spreads a failed server\'s keys over all the others.' },
    ],
    realWorld: 'Amazon\'s Dynamo paper describes this approach, and Cassandra uses it too. Looking up a key is a binary search over the sorted points.',
    lab: { kind: 'ring', task: 'Complete the three experiments.' },
    quiz: [
      { ask: 'You go from 4 to 5 servers using modulo. About how many keys move?', options: ['20%', '50%', '80%'], answer: 2, why: 'A key stays only if its hash gives the same remainder for 4 and 5, which is 1 time in 5.' },
      { ask: 'And with a hash ring that has many virtual nodes?', options: ['About 20%', 'About 50%', 'About 80%'], answer: 0, why: 'The new server takes its fair share, 1/5 of the keys. The rest stay where they are.' },
    ],
  },
  {
    id: 'maybe', line: 'speed', station: 'Definitely maybe', concept: 'Bloom filters',
    clue: 'A few bits that can say "definitely not here" without a lookup.',
    story: 'People keep trying to register usernames, and each check costs a database lookup. Could a few bits of memory answer most of them?',
    ideas: [
      { term: 'Bloom filter', text: 'A row of bits. To add a word, hash it several ways and switch on those bits.' },
      { term: 'Definitely not', text: 'If any of a word\'s bits is off, it was never added. That answer is always right.' },
      { term: 'Probably', text: 'If all its bits are on, it was probably added. Other words may have switched them on, which is a false positive.' },
    ],
    realWorld: 'Databases such as Cassandra and RocksDB use these to avoid reading files that cannot contain the key. The basic version cannot delete words, because bits are shared.',
    lab: { kind: 'bloom', task: 'Complete the three experiments.' },
    quiz: [
      { ask: 'The filter says "no". What should you do?', options: ['Check the database to be sure', 'Trust it and skip the lookup', 'Add the word'], answer: 1, why: 'A Bloom filter never gives a false "no". That is what makes it useful.' },
      { ask: 'What happens if you keep adding words without making the filter bigger?', options: ['It starts forgetting words', 'It says "probably" to nearly everything', 'It becomes slower'], answer: 1, why: 'Once most bits are on, almost every word matches. It is still never wrong about "no", but it rarely says it.' },
    ],
  },
  {
    id: 'the-rush', line: 'messages', station: 'The rush', concept: 'Queues and background work',
    clue: 'Say "got it" now, and let workers do the slow job at their own pace.',
    story: 'Users are requesting reports that take the database 100 ms each. At 9 am everyone clicks at once: 260 requests a second for four seconds, when you can build about 100.',
    ideas: [
      { term: 'Queue', text: 'Accept the job now and do it soon. The user gets "we\'re on it" in milliseconds.' },
      { term: 'Worker', text: 'A separate program that takes jobs from the queue at a pace the database can manage.' },
      { term: 'Backlog', text: 'Jobs still waiting. A queue absorbs a short burst, but if jobs always arrive faster than they finish, the backlog grows forever.' },
    ],
    realWorld: 'Jobs can be delivered twice, for example when a worker crashes just before reporting success. Design jobs so that running them twice is harmless, which is called idempotency.',
    lab: {
      kind: 'sim', task: 'Accept every report in the rush, and have fewer than 20 still waiting at the end.',
      start: {
        nodes: [client, { id: 'lb1', type: 'lb', x: 250, y: 260 }, { id: 'app1', type: 'server', x: 430, y: 160 }, { id: 'app2', type: 'server', x: 430, y: 360 }, { id: 'db1', type: 'db', x: 900, y: 260 }],
        edges: [{ from: 'users', to: 'lb1' }, { from: 'lb1', to: 'app1' }, { from: 'lb1', to: 'app2' }, { from: 'app1', to: 'db1' }, { from: 'app2', to: 'db1' }],
      },
      parts: ['lb', 'server', 'queue', 'worker', 'db'], specs: slowDb,
      traffic: { rate: (t) => (t >= 4000 && t < 8000 ? 260 : 40) }, liveRate: 40, seconds: 28,
      goal: { success: 0.99, p95: 150, budget: 480, maxBacklog: 20 }, thrifty: 390,
      hint: 'Connect the servers to a queue, the queue to workers, and the workers to the database. Remove the direct lines from servers to the database.',
    },
    quiz: [
      { ask: 'Which job should not go on a queue?', options: ['Sending a welcome email', 'Checking a password at login', 'Resizing an uploaded photo'], answer: 1, why: 'The user cannot continue without the answer. Queues suit work whose result can arrive later.' },
      { ask: 'The backlog has been growing for an hour. What does it tell you?', options: ['The queue is too small', 'Jobs arrive faster than workers finish them', 'The queue is working as intended'], answer: 1, why: 'A bigger queue only delays the problem. Add workers, make jobs faster, or accept less work.' },
    ],
  },
  {
    id: 'one-loud-user', line: 'pressure', station: 'One loud user', concept: 'Rate limiting',
    clue: 'One client sends far too much. Turn away the extra at the door.',
    story: 'One person\'s broken script is sending 700 requests a second, more than everybody else put together. Everyone is suffering for it.',
    ideas: [
      { term: 'Rate limit', text: 'A cap on how often one user can ask. Extra requests get a quick "slow down", HTTP status 429.' },
      { term: 'Token bucket', text: 'Each user has a bucket that refills steadily. Every request spends a token, and an empty bucket means wait. A full one allows a short burst.' },
      { term: 'Where to put it', text: 'As early as possible. Refusing a request at the door costs almost nothing. Refusing it after the database has done the work saves nothing.' },
    ],
    realWorld: 'Choosing what to count is the tricky part. A limit per IP address can block a whole office that shares one. Limit by account or API key when you can.',
    lab: {
      kind: 'sim', task: 'Keep the 150 requests a second from normal users working while the script runs wild.',
      start: {
        nodes: [client, { id: 'lb1', type: 'lb', x: 420, y: 260 }, { id: 'app1', type: 'server', x: 610, y: 150 }, { id: 'app2', type: 'server', x: 610, y: 370 }, { id: 'db1', type: 'db', x: 860, y: 260 }],
        edges: [{ from: 'users', to: 'lb1' }, { from: 'lb1', to: 'app1' }, { from: 'lb1', to: 'app2' }, { from: 'app1', to: 'db1' }, { from: 'app2', to: 'db1' }],
      },
      parts: ['limiter', 'lb', 'server', 'db'], traffic: { rate: steady(150), abuse: (t) => (t > 2000 ? 700 : 0) }, liveRate: 150, seconds: 15,
      goal: { success: 0.99, p95: 200, budget: 400 }, thrifty: 300,
      hint: 'Click the line from Users to the load balancer to remove it, then put a rate limiter in between.',
    },
    quiz: [
      { ask: 'A bucket holds 20 tokens and refills at 10 a second. How many requests can a quiet user send at once?', options: ['10', '20', '30'], answer: 1, why: 'The bucket is full after a quiet spell, so 20 pass at once. After that, the user gets 10 a second.' },
      { ask: 'You have five rate limiters that do not share counts. What goes wrong?', options: ['A user could get up to five times the limit', 'Requests are counted twice', 'Nothing'], answer: 0, why: 'Each one sees only its own share. Teams usually keep the counts in one shared store, such as Redis.' },
    ],
  },
  {
    id: 'launch-day', line: 'terminus', needs: ['one-goes-down', 'remember-it', 'one-loud-user'], station: 'Launch day', concept: 'Putting it all together',
    clue: 'Combine several fixes to survive your busiest day.',
    story: 'Today is the sale. Traffic climbs from 300 to 1,000 requests a second, someone is running a bot, and one of your servers will fail at the worst moment. Good luck.',
    ideas: [
      { term: 'Find the limit', text: 'Work out what each part can handle. Compare that with the peak, not the average.' },
      { term: 'Protect, then scale', text: 'Remove work you should not do (the bot), then work you have already done (the cache). Then add machines for what is left.' },
      { term: 'Plan for failure', text: 'Check the numbers again with one server missing.' },
    ],
    realWorld: 'This is how a design interview works too: estimate the load, find the bottleneck, fix it, and repeat. Explaining why you added each part matters more than the drawing.',
    lab: {
      kind: 'sim', task: 'Survive the sale: 1,000 requests a second at peak, a bot, and a server failure.',
      start: { nodes: [client, { id: 'app1', type: 'server', x: 560, y: 260 }, { id: 'db1', type: 'db', x: 900, y: 260 }], edges: [{ from: 'users', to: 'app1' }, { from: 'app1', to: 'db1' }] },
      parts: ['limiter', 'lb', 'server', 'cache', 'db'],
      traffic: { rate: (t) => Math.min(1000, 300 + t * 0.07), abuse: (t) => (t > 5000 ? 600 : 0) },
      liveRate: 300, seconds: 25, killAt: { second: 14, type: 'server' },
      goal: { success: 0.98, p95: 250, budget: 720 }, thrifty: 610,
      hint: 'Users, rate limiter, load balancer, servers, cache, database. You need enough servers for 1,000 a second with one of them gone.',
    },
    quiz: [
      { ask: 'Traffic averages 300 a second but peaks at 1,000. What should you plan for?', options: ['The average', 'The peak, with some room for failure', 'Ten times the peak'], answer: 1, why: 'Users arrive at the peak. Planning for the average fails on the day that matters most, and huge margins waste money.' },
      { ask: 'What is the best reason to add a part to a design?', options: ['Large companies use it', 'It fixes a limit you have measured or calculated', 'It might be useful later'], answer: 1, why: 'Every part costs money and can break. Each should earn its place.' },
    ],
  },
]

/** Grouped by line. Within a line, stops keep the order listed in `ORDER`. */
const ORDER = [
  'one-job', 'hand-it-over', 'only-one', 'the-maker', 'the-plug', 'pick-a-plan', 'wrap-it', 'tell-everyone', 'pattern-spotter',
  'first-request', 'more-servers', 'one-goes-down', 'remember-it', 'make-room', 'the-ring', 'maybe',
  'find-it-fast', 'five-copies', 'split-it', 'hard-choice', 'the-rush', 'broadcast', 'the-log', 'twice', 'the-outbox', 'undo-it',
  'one-loud-user', 'try-again', 'the-breaker', 'launch-day',
]
const ALL = [...PATTERN_LEVELS, ...SYSTEM_LEVELS, ...DISTRIBUTED_LEVELS]
export const LEVELS: Level[] = ORDER.map((id) => {
  const level = ALL.find((l) => l.id === id)
  if (!level) throw new Error(`No lesson called ${id}`)
  return level
})

export interface TrialResult { passed: boolean; summary: Summary; cost: number; backlog: number; checks: { label: string; value: string; ok: boolean }[] }

export function startTrial(lab: SimLab, design: Design) {
  const sim = new Simulation(design, lab.traffic, lab.specs ?? SPECS)
  const kill = lab.killAt
  if (kill) sim.at(kill.second * 1000, () => { const id = sim.firstAlive(kill.type); if (id) sim.kill(id) })
  return sim
}

const percent = (v: number) => `${(Math.floor(v * 1000) / 10).toFixed(1)}%`

export function judge(lab: SimLab, design: Design, sim: Simulation): TrialResult {
  const summary = summarise(sim.outcomes)
  const cost = designCost(design, lab.specs)
  const backlog = sim.backlog()
  const { goal } = lab
  const checks = [
    { label: `At least ${goal.success * 100}% of requests succeed`, value: percent(summary.success), ok: summary.success >= goal.success },
    { label: `95% of answers arrive within ${goal.p95} ms`, value: summary.success ? `${Math.round(summary.p95)} ms` : 'no answers', ok: summary.success > 0 && summary.p95 <= goal.p95 },
    { label: `Costs $${goal.budget} or less`, value: `$${cost}`, ok: cost <= goal.budget },
  ]
  if (goal.maxBacklog !== undefined) checks.push({ label: `Fewer than ${goal.maxBacklog} jobs still waiting`, value: String(backlog), ok: backlog < goal.maxBacklog })
  return { passed: checks.every((c) => c.ok), summary, cost, backlog, checks }
}

/** Turns the most common failure into advice the player can act on. */
export function explain(r: TrialResult): string {
  const top = r.summary.failures[0]?.failure
  const failing = r.checks.filter((c) => !c.ok)
  if (top && !r.checks[0].ok) {
    const name = SPECS[top.at].label.toLowerCase()
    if (top.code === 'unconnected') return top.at === 'client' ? 'Users have nothing to connect to. Draw a line from Users to the next part.' : `Requests reached the ${name} and had nowhere to go. Check its outgoing lines.`
    if (top.code === 'full') return `The line at the ${name} was full, so it refused requests. Add capacity there, or send it less work.`
    if (top.code === 'down') return `Most failures came from a ${name} that was down. Make sure others can take over.`
    if (top.code === 'limited') return 'The rate limiter turned away normal users.'
    return 'Answers took more than a second, so users gave up. Look for the part with the longest line.'
  }
  if (!r.checks[2].ok) return 'It works, but costs too much. Which part could you remove?'
  if (r.checks[3] && !r.checks[3].ok) return 'Jobs are arriving faster than they finish. Add workers, up to what the database can handle.'
  if (failing.length) return 'Answers are too slow. Look for the part with the longest line.'
  return 'Every goal met.'
}
