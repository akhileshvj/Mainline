import { describe, expect, it } from 'vitest'
import { LEVELS, LINES, judge, startTrial, type SimLab } from '../src/game/levels'
import { CAN_CONNECT, SINGLE_OUTPUT, SPECS, type Design, type NodeType } from '../src/engine/types'

/** Builds users -> [limiter] -> [lb] -> servers -> ... with every layer fully connected. */
function layers(...rows: [NodeType, number][]): Design {
  const nodes: Design['nodes'] = []
  const edges: Design['edges'] = []
  let previous: string[] = []
  rows.forEach(([type, count], x) => {
    const ids = Array.from({ length: count }, (_, i) => `${type}${i}`)
    ids.forEach((id, y) => nodes.push({ id, type, x: x * 150, y: y * 80 }))
    for (const from of previous) for (const to of ids) edges.push({ from, to })
    previous = ids
  })
  return { nodes, edges }
}
const U: [NodeType, number] = ['client', 1]
const LB: [NodeType, number] = ['lb', 1]
const DB: [NodeType, number] = ['db', 1]

const THRIFTY: Record<string, Design> = {
  'first-request': layers(U, ['server', 1], DB),
  'more-servers': layers(U, LB, ['server', 3], DB),
  'one-goes-down': layers(U, LB, ['server', 4], DB),
  'remember-it': layers(U, LB, ['server', 5], ['cache', 1], DB),
  'the-rush': layers(U, LB, ['server', 2], ['queue', 1], ['worker', 2], DB),
  'one-loud-user': layers(U, ['limiter', 1], LB, ['server', 2], DB),
  'launch-day': layers(U, ['limiter', 1], LB, ['server', 7], ['cache', 1], DB),
}
/** Plausible designs that miss the lesson, and must not pass. */
const WRONG: Record<string, Design[]> = {
  'more-servers': [layers(U, LB, ['server', 2], DB)],
  'one-goes-down': [layers(U, LB, ['server', 3], DB)],
  'remember-it': [layers(U, LB, ['server', 6], DB), layers(U, LB, ['server', 5], ['db', 2]), layers(U, LB, ['server', 7], ['db', 2])],
  'the-rush': [layers(U, LB, ['server', 5], DB), layers(U, LB, ['server', 2], ['queue', 1], ['worker', 1], DB)],
  'one-loud-user': [layers(U, LB, ['server', 4], DB)],
  'launch-day': [layers(U, ['limiter', 1], LB, ['server', 5], ['cache', 1], DB), layers(U, LB, ['server', 8], ['cache', 1], DB)],
}

const play = (lab: SimLab, d: Design) => {
  const sim = startTrial(lab, d)
  sim.advanceTo(lab.seconds * 1000)
  return judge(lab, d, sim)
}

for (const level of LEVELS) {
  describe(level.station, () => {
    it('has valid content', () => {
      expect(LINES.some((l) => l.id === level.line)).toBe(true)
      for (const q of level.quiz) expect(q.options[q.answer]).toBeDefined()
    })
    if (level.lab.kind !== 'sim') return
    const lab = level.lab
    it('starts with a legal design that fails', () => {
      const type = (id: string) => lab.start.nodes.find((n) => n.id === id)!.type
      for (const e of lab.start.edges) expect(CAN_CONNECT[type(e.from)]).toContain(type(e.to))
      for (const n of lab.start.nodes) if (SINGLE_OUTPUT.includes(n.type)) expect(lab.start.edges.filter((e) => e.from === n.id).length).toBeLessThanOrEqual(1)
      expect(play(lab, lab.start).passed).toBe(false)
    })
    it('can be won with the thrift star', () => {
      const r = play(lab, THRIFTY[level.id])
      console.log(level.id, r.cost, r.backlog, r.checks.map((c) => c.value).join(' | '))
      expect(THRIFTY[level.id].nodes.every((n) => n.type === 'client' || lab.parts.includes(n.type))).toBe(true)
      expect(r.checks.filter((c) => !c.ok)).toEqual([])
      expect(r.cost).toBeLessThanOrEqual(lab.thrifty)
    })
    ;(WRONG[level.id] ?? []).forEach((d, i) => it(`rejects wrong design ${i + 1}`, () => {
      const r = play(lab, d)
      console.log('wrong', level.id, i + 1, r.checks.map((c) => c.value).join(' | '))
      expect(r.passed).toBe(false)
    }))
  })
}
it('prices every part', () => { for (const s of Object.values(SPECS)) expect(s.cost).toBeGreaterThanOrEqual(0) })
