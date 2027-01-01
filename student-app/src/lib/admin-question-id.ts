export const QUESTION_ID_PREFIX: Record<string, string> = {
  'Medicine I': 'MED1',
  'Medicine II': 'MED2',
  'Surgery I': 'SUR1',
  'Surgery II': 'SUR2',
  Obstetrics: 'OBS',
  Gynaecology: 'GYN',
  Paediatrics: 'PED',
}

/** Next `PREFIX-0001` style id from existing bank ids. */
export function pickNextNumericQuestionId(prefix: string, existingIds: string[]): string {
  let max = 0
  const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const re = new RegExp(`^${escaped}-(\\d+)$`)
  for (const id of existingIds) {
    const match = id.match(re)
    if (match) max = Math.max(max, Number(match[1]))
  }
  return `${prefix}-${String(max + 1).padStart(4, '0')}`
}