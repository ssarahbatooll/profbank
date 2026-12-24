import { createHash } from 'node:crypto'

export function answerLetter(answer: unknown, choiceCount: number): string {
  if (!Number.isInteger(answer) || (answer as number) < 0 || (answer as number) >= choiceCount) return ''
  return String.fromCharCode(65 + (answer as number))
}

/** Audit serialization: compact JSON array, UTF-8, no ASCII escaping. */
export function questionContentHash(item: {
  stem?: string | null
  choices?: readonly (string | null | undefined)[] | null
  answer?: number | null
  why?: string | null
  ref?: string | null
}): string {
  const choices = item.choices ?? []
  const payload = [
    item.stem ?? '',
    choices[0] ?? '',
    choices[1] ?? '',
    choices[2] ?? '',
    choices[3] ?? '',
    choices[4] ?? '',
    answerLetter(item.answer, choices.length),
    item.why ?? '',
    item.ref ?? '',
  ]
  return createHash('sha256').update(JSON.stringify(payload), 'utf8').digest('hex')
}
