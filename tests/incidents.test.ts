import { expect, it } from 'vitest'
import { INCIDENTS } from '../src/game/incidents'
import { LEVELS } from '../src/game/levels'
it('every incident has three actions and a valid answer', () => {
  for (const i of INCIDENTS) { expect(i.actions.length).toBe(3); expect(i.actions[i.answer]).toBeDefined(); expect(i.signs.length).toBeGreaterThan(1) }
})
it('every arcade clue is unique and does not contain its own answer', () => {
  expect(new Set(LEVELS.map((l) => l.clue)).size).toBe(LEVELS.length)
  for (const l of LEVELS) expect(l.clue.toLowerCase()).not.toContain(l.concept.toLowerCase())
})
