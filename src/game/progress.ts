import { computed, reactive, watch } from 'vue'
import { LEVELS } from './levels'
import type { Design } from '../engine/types'

export interface Stars { lab: boolean; thrifty: boolean; quiz: boolean }
interface Saved { stars: Record<string, Stars>; designs: Record<string, Design>; unlockAll: boolean; best: { rush?: number; oncall?: number } }

const KEY = 'mainline-progress-v1'
function load(): Saved {
  const empty: Saved = { stars: {}, designs: {}, unlockAll: false, best: {} }
  try { return { ...empty, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') } } catch { return empty }
}
export const progress = reactive<Saved>(load())
watch(progress, () => { try { localStorage.setItem(KEY, JSON.stringify(progress)) } catch { /* storage is off: play without saving */ } }, { deep: true })

export const starsFor = (id: string): Stars => progress.stars[id] ?? { lab: false, thrifty: false, quiz: false }
export function award(id: string, won: Partial<Stars>) {
  const s = { ...starsFor(id) }
  for (const k of Object.keys(won) as (keyof Stars)[]) s[k] ||= !!won[k]
  progress.stars[id] = s
}
export function isOpen(id: string) {
  const i = LEVELS.findIndex((l) => l.id === id)
  const level = LEVELS[i]
  const before = LEVELS[i - 1]
  // Each line starts open. After that, every stop needs the one before it.
  const needs = level.needs ?? (before?.line === level.line ? [before.id] : [])
  return progress.unlockAll || starsFor(id).lab || needs.every((n) => starsFor(n).lab)
}
export const xp = computed(() => Object.values(progress.stars).reduce((n, s) => n + (s.lab ? 100 : 0) + (s.thrifty ? 50 : 0) + (s.quiz ? 50 : 0), 0))
export const maxXp = LEVELS.reduce((n, l) => n + (l.lab.kind === 'sim' ? 200 : 150), 0)
const RANKS: [number, string][] = [[0, 'Trainee'], [400, 'Signaller'], [1500, 'Dispatcher'], [3000, 'Controller'], [maxXp, 'Chief engineer']]
export const rank = computed(() => RANKS.filter(([need]) => xp.value >= need).at(-1)![1])
export function resetProgress() { progress.stars = {}; progress.designs = {}; progress.unlockAll = false; progress.best = {} }
/** Saves a score, and says whether it beat the old one. */
export function best(game: 'rush' | 'oncall', score: number) {
  if (score <= (progress.best[game] ?? 0)) return false
  progress.best[game] = score
  return true
}
