import { hash32 } from '../engine/hash'
import { rng } from '../engine/sim'

export interface Order { id: number; customer: string; country: string; day: string }
/** How many pieces a huge customer is cut into. Fewer pieces spread less evenly. */
export const PIECES = 64
export const KEYS = [
  { id: 'day', label: 'Order date', of: (o: Order) => o.day },
  { id: 'country', label: 'Country', of: (o: Order) => o.country },
  { id: 'order', label: 'Order ID', of: (o: Order) => `order-${o.id}` },
  { id: 'customer', label: 'Customer ID', of: (o: Order) => o.customer },
  { id: 'salted', label: 'Customer ID, big customers split', of: (o: Order) => (o.customer === 'celebrity' ? `celebrity-${o.id % PIECES}` : o.customer) },
]
export function makeOrders(star: boolean): Order[] {
  const random = rng(11)
  return Array.from({ length: 2000 }, (_, id) => {
    const c = random(), big = random()
    return { id, day: 'today', country: c < 0.62 ? 'India' : c < 0.82 ? 'US' : c < 0.93 ? 'UK' : 'Japan', customer: star && big < 0.45 ? 'celebrity' : `c${Math.floor(random() * 600)}` }
  })
}
export type ShardKey = (typeof KEYS)[number]

export function measure(orders: Order[], key: ShardKey) {
  const loads = [0, 0, 0, 0]
  const homes = new Map<string, Set<number>>()
  for (const o of orders) {
    const shard = hash32(key.of(o)) % 4
    loads[shard]++
    if (o.customer !== 'celebrity') homes.set(o.customer, (homes.get(o.customer) ?? new Set()).add(shard))
  }
  const hottest = Math.max(...loads) / (orders.length / 4)
  /** True when every ordinary customer's orders sit on a single shard. */
  const together = [...homes.values()].every((s) => s.size === 1)
  return { loads, hottest, together, good: hottest <= 1.3 && together }
}
