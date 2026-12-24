export type AnswerKeyFailure =
  | 'missing'
  | 'ambiguous'
  | 'not_a_letter'
  | 'out_of_range'
  | 'missing_option'

export type AnswerKeyResult =
  | { ok: true; index: number; letter: string }
  | { ok: false; reason: AnswerKeyFailure }

const LETTERS = ['A', 'B', 'C', 'D', 'E'] as const

export function parseAnswerKey(
  raw: unknown,
  choices: readonly unknown[],
): AnswerKeyResult {
  if (raw === null || raw === undefined) return { ok: false, reason: 'missing' }
  if (typeof raw === 'number') {
    if (!Number.isInteger(raw)) return { ok: false, reason: 'not_a_letter' }
    return indexResult(raw, choices)
  }
  const text = String(raw).trim()
  if (!text) return { ok: false, reason: 'missing' }
  if (/[\/,&]| or | and /i.test(text) || text.length !== 1) {
    return { ok: false, reason: text.length === 1 ? 'not_a_letter' : 'ambiguous' }
  }
  const upper = text.toUpperCase()
  if (upper >= 'A' && upper <= 'E') {
    return indexResult(upper.charCodeAt(0) - 65, choices)
  }
  if (/^[0-4]$/.test(text)) return indexResult(Number(text), choices)
  return { ok: false, reason: 'not_a_letter' }
}

function indexResult(index: number, choices: readonly unknown[]): AnswerKeyResult {
  if (index < 0 || index >= LETTERS.length) return { ok: false, reason: 'out_of_range' }
  if (index >= choices.length) return { ok: false, reason: 'missing_option' }
  const choice = choices[index]
  if (choice == null || !String(choice).trim()) return { ok: false, reason: 'missing_option' }
  return { ok: true, index, letter: LETTERS[index] }
}

export function requireAnswerIndex(raw: unknown, choices: readonly unknown[]): number {
  const parsed = parseAnswerKey(raw, choices)
  if (!parsed.ok) {
    throw new Error(`Invalid answer key (${parsed.reason}).`)
  }
  return parsed.index
}
