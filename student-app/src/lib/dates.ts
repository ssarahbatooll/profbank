export function daysUntilExam(examIso: string | undefined): number | null {
  if (!examIso) return null
  const end = new Date(examIso + 'T00:00:00')
  if (Number.isNaN(end.getTime())) return null
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.ceil((end.getTime() - today.getTime()) / 86400000)
}