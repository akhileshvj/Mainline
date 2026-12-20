interface Entry<K, V> { key: K; value: V; prev: Entry<K, V> | null; next: Entry<K, V> | null }

/** Least-recently-used cache: hash map for lookup, doubly linked list for order. O(1) get and set. */
export class LRU<K, V> {
  private map = new Map<K, Entry<K, V>>()
  private head: Entry<K, V> | null = null // most recent
  private tail: Entry<K, V> | null = null // next to be evicted

  constructor(readonly capacity: number) {}

  get size() { return this.map.size }

  get(key: K): V | undefined {
    const e = this.map.get(key)
    if (!e) return undefined
    this.unlink(e)
    this.toFront(e)
    return e.value
  }

  /** Returns the evicted key, if any. */
  set(key: K, value: V): K | undefined {
    const found = this.map.get(key)
    if (found) {
      found.value = value
      this.unlink(found)
      this.toFront(found)
      return undefined
    }
    let evicted: K | undefined
    if (this.map.size >= this.capacity && this.tail) {
      evicted = this.tail.key
      this.map.delete(this.tail.key)
      this.unlink(this.tail)
    }
    const e: Entry<K, V> = { key, value, prev: null, next: null }
    this.map.set(key, e)
    this.toFront(e)
    return evicted
  }

  clear() { this.map.clear(); this.head = this.tail = null }

  /** Most recent first. */
  keys(): K[] {
    const out: K[] = []
    for (let e = this.head; e; e = e.next) out.push(e.key)
    return out
  }

  private unlink(e: Entry<K, V>) {
    if (e.prev) e.prev.next = e.next; else this.head = e.next
    if (e.next) e.next.prev = e.prev; else this.tail = e.prev
    e.prev = e.next = null
  }

  private toFront(e: Entry<K, V>) {
    e.next = this.head
    if (this.head) this.head.prev = e
    this.head = e
    if (!this.tail) this.tail = e
  }
}
