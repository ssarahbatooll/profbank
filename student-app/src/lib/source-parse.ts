/** Parse master/source MCQ fields into pb_items shape. */

import { parseAnswerKey } from './answer-key'

const BOOK_TO_SUBJECT: Record<string, string> = {
  'Medicine-I': 'Medicine I',
  'Medicine-II': 'Medicine II',
  Obstetrics: 'Obstetrics',
  Gynecology: 'Gynaecology',
  Pediatrics: 'Paediatrics',
  'Surgery-I': 'Surgery I',
  'Surgery-II': 'Surgery II',
}

export function studySubjectFromSource(source: {
  book?: string | null
  subject?: string | null
}): string {
  const book = (source.book ?? '').trim()
  if (book && BOOK_TO_SUBJECT[book]) return BOOK_TO_SUBJECT[book]
  const subj = (source.subject ?? '').trim()
  if (subj === 'Gynecology') return 'Gynaecology'
  if (subj === 'Pediatrics') return 'Paediatrics'
  if (subj === 'Medicine') return 'Medicine I'
  if (subj === 'Surgery') return 'Surgery I'
  return subj || 'Unknown'
}

export function parseOptionsJson(raw: string | null | undefined): Record<string, string> | unknown[] {
  if (!raw?.trim()) return {}
  try {
    return JSON.parse(raw) as Record<string, string>
  } catch {
    return {}
  }
}

function splitNumberedChoiceBlob(text: string): string[] {
  const parts = text
    .split(/\s+\d+[\.\)]\s+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 2)
  return parts.length >= 3 ? parts.slice(0, 5) : []
}

export function choicesFromOptions(options: Record<string, string>): string[] {
  const letters = ['a', 'b', 'c', 'd', 'e']
  const out: string[] = []
  for (const letter of letters) {
    const v = options[letter] ?? options[letter.toUpperCase()]
    if (v != null && String(v).trim()) out.push(String(v).trim())
  }
  if (out.length >= 3) return out.slice(0, 5)
  const values = Object.values(options)
    .map((v) => String(v).trim())
    .filter(Boolean)
  if (values.length === 1) {
    const split = splitNumberedChoiceBlob(values[0])
    if (split.length >= 3) return split
  }
  if (values.length >= 3) return values.slice(0, 5)
  return out
}

export function choicesFromOptionsJson(raw: string | null | undefined): string[] {
  const parsed = parseOptionsJson(raw)
  if (Array.isArray(parsed)) {
    const list = parsed.map((v) => String(v).trim()).filter(Boolean)
    return list.length >= 3 ? list.slice(0, 5) : []
  }
  return choicesFromOptions(parsed as Record<string, string>)
}

export type SourceParseIssue =
  | 'empty_stem'
  | 'missing_options'
  | 'invalid_answer_key'
  | 'missing_explanation'
  | 'flagged_needs_review'

export function answerIndexFromKey(
  possibleKey: string | null | undefined,
  choiceCount: number,
): number | null {
  const choices = Array.from({ length: Math.max(0, choiceCount) }, (_, i) => `option-${i}`)
  const parsed = parseAnswerKey(possibleKey, choices)
  return parsed.ok ? parsed.index : null
}

export type SourceItemFields = {
  id: string
  subject: string
  topic: string
  stem: string
  choices: string[]
  answer: number
  why: string
  ref: string
}

export type SourceParseResult =
  | { ok: true; fields: SourceItemFields }
  | { ok: false; id: string; issues: SourceParseIssue[] }

export function parseSourceRecord(source: {
  source_id?: string
  id?: string
  book?: string | null
  subject?: string | null
  topic?: string | null
  stem?: string | null
  options_json?: string | null
  possible_key?: string | null
  explanation?: string | null
  reference?: string | null
  needs_review?: string | null
  flags?: string | null
}): SourceParseResult {
  const id = (source.source_id ?? source.id ?? '').trim()
  const issues: SourceParseIssue[] = []
  if (!id) issues.push('empty_stem')
  const stem = (source.stem ?? '').trim()
  if (!stem) issues.push('empty_stem')
  if ((source.needs_review ?? '').trim().toLowerCase() === 'yes' || (source.flags ?? '').trim()) {
    issues.push('flagged_needs_review')
  }
  const choices = choicesFromOptionsJson(source.options_json)
  if (choices.length < 3) issues.push('missing_options')
  const answer = parseAnswerKey(source.possible_key, choices)
  if (!answer.ok) issues.push('invalid_answer_key')
  const why = (source.explanation ?? '').trim()
  const ref = (source.reference ?? '').trim()
  if (!why) issues.push('missing_explanation')
  if (issues.length) return { ok: false, id: id || 'unknown', issues }
  return {
    ok: true,
    fields: {
      id,
      subject: studySubjectFromSource(source),
      topic: (source.topic ?? 'General').trim(),
      stem,
      choices,
      answer: answer.ok ? answer.index : -1,
      why,
      ref,
    },
  }
}

/** @deprecated Prefer parseSourceRecord — throws instead of quarantine metadata. */
export function sourceToItemFields(source: {
  source_id?: string
  id?: string
  book?: string | null
  subject?: string | null
  topic?: string | null
  stem?: string | null
  options_json?: string | null
  possible_key?: string | null
  explanation?: string | null
  reference?: string | null
}) {
  const parsed = parseSourceRecord(source)
  if (!parsed.ok) {
    throw new Error(`${parsed.id}: ${parsed.issues.join(', ')}`)
  }
  return parsed.fields
}