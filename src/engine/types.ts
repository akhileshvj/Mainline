export type NodeType = 'client' | 'limiter' | 'lb' | 'server' | 'cache' | 'queue' | 'worker' | 'db'

export interface DesignNode { id: string; type: NodeType; x: number; y: number }
export interface Edge { from: string; to: string }
export interface Design { nodes: DesignNode[]; edges: Edge[] }

export interface Spec {
  label: string
  cost: number
  slots: number      // requests handled at the same time
  serviceMs: number  // average time spent on one request
  queueLimit: number // requests allowed to wait before new ones are refused
  about: string
}

export type Specs = Record<NodeType, Spec>

export const SPECS: Specs = {
  client: { label: 'Users', cost: 0, slots: Infinity, serviceMs: 0, queueLimit: 0, about: 'Where requests come from.' },
  limiter: { label: 'Rate limiter', cost: 20, slots: Infinity, serviceMs: 0, queueLimit: 0, about: 'Allows each user 10 requests a second, with bursts of 20.' },
  lb: { label: 'Load balancer', cost: 30, slots: Infinity, serviceMs: 1, queueLimit: 0, about: 'Takes turns between servers. Needs a second to notice a dead one.' },
  server: { label: 'App server', cost: 50, slots: 8, serviceMs: 30, queueLimit: 100, about: 'Handles 8 requests at once, about 30 ms each plus any time spent waiting for data.' },
  cache: { label: 'Cache', cost: 60, slots: Infinity, serviceMs: 1, queueLimit: 0, about: 'Remembers the 300 most recently used items and answers in about 1 ms.' },
  queue: { label: 'Queue', cost: 30, slots: Infinity, serviceMs: 1, queueLimit: 5000, about: 'Says "got it" straight away and holds jobs until a worker is free.' },
  worker: { label: 'Worker', cost: 40, slots: 5, serviceMs: 20, queueLimit: 0, about: 'Takes jobs from a queue, 5 at a time.' },
  db: { label: 'Database', cost: 150, slots: 10, serviceMs: 20, queueLimit: 200, about: 'Handles 10 requests at once, about 20 ms each.' },
}

/** Which parts may call which. The order of types means a design can never contain a loop. */
export const CAN_CONNECT: Record<NodeType, NodeType[]> = {
  client: ['limiter', 'lb', 'server'],
  limiter: ['lb', 'server'],
  lb: ['server'],
  server: ['cache', 'queue', 'db'],
  cache: ['db'],
  queue: ['worker'],
  worker: ['cache', 'db'],
  db: [],
}
/** These forward to exactly one place. */
export const SINGLE_OUTPUT: NodeType[] = ['client', 'limiter']

export function designCost(d: Design, specs: Specs = SPECS) {
  return d.nodes.reduce((sum, n) => sum + specs[n.type].cost, 0)
}
