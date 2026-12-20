/** Binary min-heap. Equal keys come out in insertion order, which keeps runs repeatable. */
export class MinHeap<T> {
  private items: { key: number; seq: number; value: T }[] = []
  private seq = 0

  get size() { return this.items.length }
  peekKey(): number | undefined { return this.items[0]?.key }

  push(key: number, value: T) {
    const a = this.items
    const item = { key, seq: this.seq++, value }
    let i = a.length
    a.push(item)
    while (i > 0) {
      const parent = (i - 1) >> 1
      if (!this.before(item, a[parent])) break
      a[i] = a[parent]
      i = parent
    }
    a[i] = item
  }

  pop(): T | undefined {
    const a = this.items
    if (a.length === 0) return undefined
    const top = a[0]
    const last = a.pop()!
    if (a.length > 0) {
      let i = 0
      for (;;) {
        let child = 2 * i + 1
        if (child >= a.length) break
        if (child + 1 < a.length && this.before(a[child + 1], a[child])) child++
        if (!this.before(a[child], last)) break
        a[i] = a[child]
        i = child
      }
      a[i] = last
    }
    return top.value
  }

  private before(x: { key: number; seq: number }, y: { key: number; seq: number }) {
    return x.key < y.key || (x.key === y.key && x.seq < y.seq)
  }
}
