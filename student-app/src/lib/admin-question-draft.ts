export type QuestionDraft = {
  stem: string
  choices: string[]
  answer: number
  why: string
  ref: string
}

export function parseQuestionDraft(text: string): QuestionDraft | null {
  const trimmed = text.trim()
  const json = trimmed.startsWith('{') ? trimmed : trimmed.match(/\{[\s\S]*\}/)?.[0]
  if (!json) return null
  try {
    const raw = JSON.parse(json) as Record<string, unknown>
    const choices = (Array.isArray(raw.choices) ? raw.choices : [])
      .map((choice) => String(choice).trim())
      .filter(Boolean)
      .slice(0, 5)
    const answer = Number(raw.answer)
    if (choices.length < 3 || !Number.isInteger(answer) || answer < 0 || answer >= choices.length) return null
    const stem = String(raw.stem ?? '').trim()
    const why = String(raw.why ?? '').trim()
    const ref = String(raw.ref ?? '').trim() || 'Pending clinical review'
    if (!stem || !why) return null
    return { stem, choices, answer, why, ref }
  } catch {
    return null
  }
}

export function parseExplanationDraft(text: string): { why: string; ref: string } | null {
  const trimmed = text.trim()
  const json = trimmed.startsWith('{') ? trimmed : trimmed.match(/\{[\s\S]*\}/)?.[0]
  if (!json) return null
  try {
    const raw = JSON.parse(json) as Record<string, unknown>
    const why = String(raw.why ?? '').trim()
    const ref = String(raw.ref ?? '').trim() || 'Pending clinical review'
    if (!why) return null
    return { why, ref }
  } catch {
    return null
  }
}