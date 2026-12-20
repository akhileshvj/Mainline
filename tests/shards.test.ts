import { expect, it } from 'vitest'
import { KEYS, makeOrders, measure } from '../src/game/shards'
const good = (star: boolean) => KEYS.filter((k) => measure(makeOrders(star), k).good).map((k) => k.id)
it('customer ID works until a celebrity arrives, and then only splitting does', () => {
  expect(good(false)).toContain('customer')
  expect(good(false)).not.toEqual(expect.arrayContaining(['day']))
  expect(good(true)).toEqual(['salted'])
})
