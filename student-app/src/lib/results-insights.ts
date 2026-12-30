import { plainText } from './rich-content'
import type { CatalogItem } from './study-insights'
import { DAILY_QUESTIONS, studyInsights } from './study-insights'
import type { Progress } from './engine'

export type TimedAttempt = { id: string; at: number; pick: number; ok: boolean }

export type WeakArea = {
  topic: string
  missed: number
  answered: number
  accuracy: number
}

export type SlowItem = {
  id: string
  seconds: number
}

export type TopicComparison = {
  previousAccuracy: number
  currentAccuracy: number
  delta: number
}

const SESSION_GAP_MS = 30 * 60_000
const MAX_QUESTION_SECONDS = 120

export function questionTimings(attempts: TimedAttempt[]): SlowItem[] {
  const ordered = [...attempts].filter((attempt) => attempt.at && attempt.pick >= 0).sort((a, b) => a.at - b.at)
  const latest = new Map<string, number>()
  let previous = 0
  for (const attempt of ordered) {
    if (previous) latest.set(attempt.id, Math.min(MAX_QUESTION_SECONDS, Math.max(1, Math.round((attempt.at - previous) / 1000))))
    previous = attempt.at
  }
  return [...latest.entries()]
    .map(([id, seconds]) => ({ id, seconds }))
    .sort((a, b) => b.seconds - a.seconds)
}

export function testTimings(started: number, answers: { id: string; at?: number; pick: number }[]): SlowItem[] {
  return questionTimings(
    answers.map((answer, index) => ({
      id: answer.id,
      pick: answer.pick,
      ok: false,
      at: answer.at ?? started + (index + 1) * 1000,
    })),
  )
}

export function weakAreas(
  answers: { id: string; pick: number; ok: boolean }[],
  topicOf: (id: string) => string | undefined,
): WeakArea[] {
  const rows = new Map<string, { missed: number; answered: number }>()
  for (const answer of answers) {
    if (answer.pick < 0) continue
    const topic = topicOf(answer.id)
    if (!topic) continue
    const row = rows.get(topic) ?? { missed: 0, answered: 0 }
    row.answered++
    if (!answer.ok) row.missed++
    rows.set(topic, row)
  }
  return [...rows.entries()]
    .filter(([, row]) => row.missed > 0)
    .map(([topic, row]) => ({
      topic,
      missed: row.missed,
      answered: row.answered,
      accuracy: Math.round((100 * (row.answered - row.missed)) / row.answered),
    }))
    .sort((a, b) => a.accuracy - b.accuracy || b.missed - a.missed)
}

export function previousTopicComparison(attempts: TimedAttempt[]): TopicComparison | null {
  const ordered = [...attempts].filter((attempt) => attempt.at && attempt.pick >= 0).sort((a, b) => a.at - b.at)
  if (ordered.length < 2) return null
  const sessions: TimedAttempt[][] = []
  for (const attempt of ordered) {
    const current = sessions.at(-1)
    if (!current || attempt.at - current.at(-1)!.at > SESSION_GAP_MS || current.some((row) => row.id === attempt.id)) sessions.push([attempt])
    else current.push(attempt)
  }
  if (sessions.length < 2) return null
  const accuracy = (rows: TimedAttempt[]) => {
    const latest = new Map<string, boolean>()
    for (const row of rows) latest.set(row.id, row.ok)
    const values = [...latest.values()]
    return values.length ? Math.round((100 * values.filter(Boolean).length) / values.length) : 0
  }
  const previousAccuracy = accuracy(sessions.at(-2)!)
  const currentAccuracy = accuracy(sessions.at(-1)!)
  return { previousAccuracy, currentAccuracy, delta: currentAccuracy - previousAccuracy }
}

export function firstUnansweredIndex(ids: string[], latest: Record<string, unknown>) {
  return ids.findIndex((id) => !latest[id])
}

export function drCatMistakeRecap(
  missed: { id: string; topic?: string; why?: string }[],
  name?: string,
) {
  const picks = missed.slice(0, 3)
  if (!picks.length) return null
  const who = name?.trim() ? `, ${name.trim()}` : ''
  const lines = picks.map((item, index) => {
    const topic = item.topic || 'this topic'
    const clue = (item.why ? plainText(item.why) : undefined)?.split(/(?<=\.)\s/)[0]?.trim()
    return `${index + 1}. ${topic}${clue ? ` — ${clue}` : ' — review the explanation and the clue you skipped.'}`
  })
  return {
    title: `Dr Cat’s recap${who}`,
    intro: picks.length === 1 ? 'This miss is the one to lock in before you move on.' : `These ${picks.length} misses mattered most.`,
    lines,
  }
}

export function dailyStudyProgress(progress: Progress, catalog: CatalogItem[], now = Date.now()) {
  const insights = studyInsights(progress, catalog, now)
  const today = insights.days.get(insights.today)
  const answered = today?.questions.size ?? 0
  return {
    streak: insights.current,
    answered,
    goal: DAILY_QUESTIONS,
    met: insights.qualifies(insights.today),
  }
}
