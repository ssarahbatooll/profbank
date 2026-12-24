import type { Answer, Progress } from './engine'
import type { PublicQuestion } from './module-practice'

export type ReviewPayload = PublicQuestion & {
  answer: number
  why?: string
  ref?: string
}

export function stripQuestion(q: PublicQuestion): PublicQuestion {
  return {
    id: q.id,
    subject: q.subject,
    topic: q.topic,
    stem: q.stem,
    choices: q.choices,
  }
}

export function revealQuestion(q: PublicQuestion): ReviewPayload | null {
  if (typeof q.answer !== 'number' || !Number.isInteger(q.answer)) return null
  return {
    id: q.id,
    subject: q.subject,
    topic: q.topic,
    stem: q.stem,
    choices: q.choices,
    answer: q.answer,
    why: q.why,
    ref: q.ref,
  }
}

export function mergeQuestions(
  current: PublicQuestion[] | undefined,
  incoming: Array<PublicQuestion | ReviewPayload | null | undefined>,
): PublicQuestion[] {
  const map = new Map((current ?? []).map((q) => [q.id, q]))
  for (const item of incoming) {
    if (!item?.id) continue
    const prev = map.get(item.id)
    map.set(item.id, prev ? { ...prev, ...item } : item)
  }
  return [...map.values()]
}

export function authorizedReview(
  question: PublicQuestion | undefined,
  progress: Progress,
  questionId: string,
): ReviewPayload | null {
  if (!question || question.id !== questionId) return null
  const timedActive = progress.tests[0] && !progress.tests[0].done && progress.tests[0].until
  if (timedActive) return null
  return revealQuestion(question)
}

export function lastAttempt(progress: Progress): Answer | null {
  return progress.tests[0]?.answers.at(-1) ?? null
}