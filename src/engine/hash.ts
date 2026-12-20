/** FNV-1a with a final mix so that similar strings land far apart. Unsigned 32-bit. */
export function hash32(text: string, seed = 0): number {
  let h = (0x811c9dc5 ^ seed) >>> 0
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  h ^= h >>> 16
  h = Math.imul(h, 0x85ebca6b)
  h ^= h >>> 13
  h = Math.imul(h, 0xc2b2ae35)
  h ^= h >>> 16
  return h >>> 0
}

/** Consistent-hash ring. Each server owns `replicas` points; a key belongs to the next point clockwise. */
export class HashRing {
  readonly points: { at: number; server: string }[] = []

  constructor(servers: string[], replicas = 1) {
    for (const server of servers) {
      for (let r = 0; r < replicas; r++) this.points.push({ at: hash32(`${server}#${r}`), server })
    }
    this.points.sort((a, b) => a.at - b.at)
  }

  lookup(key: string): string {
    const h = hash32(key)
    let lo = 0
    let hi = this.points.length
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (this.points[mid].at < h) lo = mid + 1; else hi = mid
    }
    return this.points[lo % this.points.length].server
  }
}

export function moduloLookup(servers: string[], key: string): string {
  return servers[hash32(key) % servers.length]
}

export class BloomFilter {
  readonly bits: boolean[]
  constructor(readonly size: number, readonly hashes: number) { this.bits = Array(size).fill(false) }
  positions(word: string): number[] {
    return Array.from({ length: this.hashes }, (_, i) => hash32(word, (i + 1) * 0x9e3779b1) % this.size)
  }
  add(word: string) { for (const p of this.positions(word)) this.bits[p] = true }
  mightContain(word: string) { return this.positions(word).every((p) => this.bits[p]) }
}
