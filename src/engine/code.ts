export interface Slot { options: string[]; answer: number }
export interface CodeLab {
  kind: 'code'
  task: string
  /** Ready-made helpers the player can read but not change. */
  given: string
  /** Code with {{slot}} gaps. */
  code: string
  slots: Record<string, Slot>
  /** Runs after the player's code. Calls check(label, passed). */
  checks: string
}
export interface CodeResult { passed: boolean; log: string[]; checks: { label: string; ok: boolean }[]; error: string | null }

export const splitCode = (code: string) => code.split(/\{\{(\w+)\}\}/).map((text, i) => ({ slot: i % 2 === 1, text }))

/**
 * Runs the assembled lesson code for real. Only text written by the lesson authors can be chosen,
 * so nothing typed by a user is ever executed.
 */
export function runCode(lab: CodeLab, picks: Record<string, number>): CodeResult {
  const player = splitCode(lab.code).map((p) => (p.slot ? lab.slots[p.text].options[picks[p.text]] : p.text)).join('')
  const log: string[] = []
  const checks: { label: string; ok: boolean }[] = []
  let error: string | null = null
  try {
    new Function('log', 'check', `'use strict';\n${lab.given}\n${player}\n${lab.checks}`)(
      (...parts: unknown[]) => { if (log.length < 40) log.push(parts.join(' ')) },
      (label: string, ok: unknown) => { checks.push({ label, ok: ok === true }) },
    )
  } catch (e) { error = e instanceof Error ? `${e.name}: ${e.message}` : String(e) }
  return { passed: !error && checks.length > 0 && checks.every((c) => c.ok), log, checks, error }
}
