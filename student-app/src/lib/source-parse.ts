/** Parse master/source MCQ fields into pb_items shape. */

export function parseOptionsJson(raw: string | null | undefined): Record<string, string> {
  if (!raw?.trim()) return {}
  try {
    return JSON.parse(raw) as Record<string, string>
  } catch {
    return {}
  }
}

export function choicesFromOptions(options: Record<string, string>): string[] {
  const letters = ['a', 'b', 'c', 'd', 'e']
  const out: string[] = []
  for (const letter of letters) {
    const v = options[letter] ?? options[letter.toUpperCase()]
    if (v != null && String(v).trim()) out.push(String(v).trim())
    else if (out.length) break
  }
  return out
}

export function answerIndexFromKey(possibleKey: string | null | undefined, choiceCount: number): number {
  const k = (possibleKey ?? '').trim().toLowerCase()
  if (k.length !== 1 || k < 'a' || k > 'z') return 0
  const i = k.charCodeAt(0) - 97
  return i >= 0 && i < choiceCount ? i : 0
}

export function sourceToItemFields(source: {
  source_id?: string
  id?: string
  subject?: string | null
  topic?: string | null
  stem?: string | null
  options_json?: string | null
  possible_key?: string | null
  explanation?: string | null
  reference?: string | null
}) {
  const options = parseOptionsJson(source.options_json)
  const choices = choicesFromOptions(options)
  if (choices.length < 3) {
    throw new Error('Source record has fewer than three options')
  }
  const answer = answerIndexFromKey(source.possible_key, choices.length)
  return {
    id: source.source_id ?? source.id ?? '',
    subject: (source.subject ?? 'Unknown').trim(),
    topic: (source.topic ?? 'General').trim(),
    stem: (source.stem ?? '').trim(),
    choices,
    answer,
    why: (source.explanation ?? '').trim() || 'Pending editorial review.',
    ref: (source.reference ?? '').trim() || 'See source PDF',
  }
}