import type { Progress } from '@/lib/engine'
import { getEnv } from '../env'

export type MedaiQuestionContext = {
  id: string
  subject: string
  topic: string
  stem: string
  choices: string[]
  officialAnswerIndex: number
  officialAnswerLetter: string
  reviewedExplanation: string | null
  unverifiedExplanation: string | null
  explanationStatus: 'clinically_approved' | 'unverified'
  reference: string | null
  attempt?: {
    selectedIndex: number | null
    selectedLetter: string | null
    answeredCorrectly: boolean | null
    timedTestActive: boolean
  }
  examples: { title: string; body: string; category: string }[]
}

type ItemRow = {
  id: string
  subject?: string
  topic?: string
  stem?: string
  choices?: string[]
  answer?: number
  why?: string
  ref?: string
  active?: boolean
}

async function fetchItem(questionId: string): Promise<ItemRow | null> {
  const env = getEnv()
  const r = await fetch(
    `${env.SUPABASE_URL}/rest/v1/pb_items?id=eq.${encodeURIComponent(questionId)}&select=id,subject,topic,stem,choices,answer,why,ref,active&limit=1`,
    {
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY!,
        Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY!,
      },
    },
  )
  if (!r.ok) return null
  const rows = (await r.json()) as ItemRow[]
  return rows[0] ?? null
}

async function fetchExamples(questionId: string) {
  const env = getEnv()
  const r = await fetch(
    `${env.SUPABASE_URL}/rest/v1/pb_medai_examples?question_id=eq.${encodeURIComponent(questionId)}&reviewed=eq.true&select=title,body,category&limit=5`,
    {
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY!,
        Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY!,
      },
    },
  )
  if (!r.ok) return []
  return (await r.json()) as { title: string; body: string; category: string }[]
}

function letterFromIndex(index: number) {
  return String.fromCharCode(97 + index)
}

export function attemptForQuestion(progress: Progress | undefined, questionId: string) {
  if (!progress) return undefined
  let selectedIndex: number | null = null
  let answeredCorrectly: boolean | null = null
  let timedTestActive = false
  for (const t of progress.tests ?? []) {
    if (t.until && !t.done) timedTestActive = true
    for (const a of t.answers) {
      if (a.id === questionId) {
        selectedIndex = a.pick >= 0 ? a.pick : null
        answeredCorrectly = a.pick >= 0 ? a.ok : null
      }
    }
  }
  for (const state of Object.values(progress.modules ?? {})) {
    const status = state.latest?.[questionId]
    if (!status) continue
    selectedIndex = status.pick >= 0 ? status.pick : selectedIndex
    answeredCorrectly = status.pick >= 0 ? status.ok : answeredCorrectly
  }
  if (selectedIndex === null && !timedTestActive) return undefined
  return {
    selectedIndex,
    selectedLetter: selectedIndex != null ? letterFromIndex(selectedIndex) : null,
    answeredCorrectly,
    timedTestActive,
  }
}

export async function loadMedaiQuestionContext(
  questionId: string,
  progress?: Progress,
  options?: { revealKey?: boolean },
): Promise<MedaiQuestionContext | null> {
  const item = await fetchItem(questionId)
  if (!item?.stem || !item.choices?.length) return null

  const attempt = attemptForQuestion(progress, questionId)
  const revealKey =
    options?.revealKey ??
    !(attempt?.timedTestActive && attempt.answeredCorrectly === null)

  const answerIndex =
    typeof item.answer === 'number' &&
    item.answer >= 0 &&
    item.answer < item.choices.length &&
    Number.isInteger(item.answer)
      ? item.answer
      : -1

  const examples = await fetchExamples(questionId)
  const { isClinicallyApproved } = await import('../admin/staging-queue')
  const approved = await isClinicallyApproved(questionId).catch(() => false)
  const explanation = item.why?.trim() || null

  return {
    id: item.id,
    subject: item.subject ?? 'Unknown',
    topic: item.topic ?? 'General',
    stem: item.stem,
    choices: item.choices,
    officialAnswerIndex: revealKey ? answerIndex : -1,
    officialAnswerLetter: revealKey && answerIndex >= 0 ? letterFromIndex(answerIndex) : '',
    reviewedExplanation: approved ? explanation : null,
    unverifiedExplanation: approved ? null : explanation,
    explanationStatus: approved ? 'clinically_approved' : 'unverified',
    reference: approved ? item.ref?.trim() || null : null,
    attempt: attempt
      ? {
          selectedIndex: attempt.selectedIndex,
          selectedLetter: attempt.selectedLetter,
          answeredCorrectly: attempt.answeredCorrectly,
          timedTestActive: attempt.timedTestActive,
        }
      : undefined,
    examples,
  }
}

export function buildMedaiInputPayload(
  ctx: MedaiQuestionContext,
  studentMessage: string,
  history: { role: 'user' | 'assistant'; content: string }[],
) {
  return {
    question: {
      id: ctx.id,
      subject: ctx.subject,
      topic: ctx.topic,
      stem: ctx.stem,
      choices: ctx.choices,
      official_answer_index: ctx.officialAnswerIndex >= 0 ? ctx.officialAnswerIndex : undefined,
      official_answer_letter: ctx.officialAnswerLetter || undefined,
      reviewed_explanation: ctx.reviewedExplanation,
      unverified_explanation: ctx.unverifiedExplanation,
      explanation_status: ctx.explanationStatus,
      reference: ctx.reference,
      reviewed_examples: ctx.examples,
    },
    student_attempt: ctx.attempt,
    conversation_history: history.slice(-8),
    student_message: studentMessage,
  }
}