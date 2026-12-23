import type { Progress } from './engine'

export type TopicStat = { topic: string; correct: number; total: number }

export function topicBreakdown(
  progress: Progress,
  topicOf: (id: string) => string | undefined,
): TopicStat[] {
  const map = new Map<string, [number, number]>()
  for (const t of progress.tests.filter((x) => x.done)) {
    for (const a of t.answers) {
      const topic = topicOf(a.id) || 'Archived'
      const cur = map.get(topic) || [0, 0]
      cur[0] += Number(a.ok)
      cur[1] += 1
      map.set(topic, cur)
    }
  }
  return [...map.entries()]
    .map(([topic, [correct, total]]) => ({ topic, correct, total }))
    .sort((a, b) => a.correct / a.total - b.correct / b.total)
}

export function accuracy(answers: { ok: boolean }[]): number | null {
  if (!answers.length) return null
  return Math.round((100 * answers.filter((a) => a.ok).length) / answers.length)
}