import { describe, expect, it } from 'vitest'
import { LEVELS, LINES } from '../src/game/levels'
import { runCode, splitCode, type CodeLab } from '../src/engine/code'

function* combinations(lab: CodeLab, names = Object.keys(lab.slots)): Generator<Record<string, number>> {
  if (!names.length) { yield {}; return }
  const [first, ...rest] = names
  for (let i = 0; i < lab.slots[first].options.length; i++) for (const other of combinations(lab, rest)) yield { [first]: i, ...other }
}

for (const level of LEVELS) {
  const lab = level.lab
  if (lab.kind === 'code') {
    describe(`code: ${level.station}`, () => {
      const answer = Object.fromEntries(Object.entries(lab.slots).map(([k, s]) => [k, s.answer]))
      it('uses each slot exactly once', () => {
        expect(splitCode(lab.code).filter((p) => p.slot).map((p) => p.text).sort()).toEqual(Object.keys(lab.slots).sort())
      })
      it('passes with the intended answer', () => {
        const r = runCode(lab, answer)
        expect(r.error).toBeNull()
        expect(r.checks.filter((c) => !c.ok)).toEqual([])
        expect(r.passed).toBe(true)
      })
      it('rejects every other combination, and the starting one', () => {
        const passing = [...combinations(lab)].filter((c) => runCode(lab, c).passed)
        expect(passing).toEqual([answer])
        expect(Object.values(answer).some((a) => a !== 0)).toBe(true)
      })
    })
  }
  if (lab.kind === 'sort') {
    it(`sort: ${level.station} uses every pile`, () => {
      expect(new Set(lab.cards.map((c) => c.pile))).toEqual(new Set(lab.piles.keys()))
    })
  }
}
describe('course', () => {
  it('has 30 unique lessons grouped by line', () => {
    expect(LEVELS.length).toBe(30)
    expect(new Set(LEVELS.map((l) => l.id)).size).toBe(30)
    const runs = LEVELS.map((l) => l.line).filter((line, i, all) => line !== all[i - 1])
    expect(runs).toEqual(LINES.map((l) => l.id))
  })
  it('does not give quiz answers away by position', () => {
    const at = [0, 0, 0]
    for (const l of LEVELS) for (const q of l.quiz) at[q.answer]++
    console.log('answer positions', at)
    expect(Math.max(...at) / at.reduce((a, b) => a + b)).toBeLessThan(0.65)
  })
})
