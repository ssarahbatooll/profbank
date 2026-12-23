import { getEnv } from './env'

function headers() {
  const env = getEnv()
  const key = env.SUPABASE_SERVICE_ROLE_KEY!
  return {
    apikey: key,
    Authorization: 'Bearer ' + key,
    'Content-Type': 'application/json',
    Prefer: 'return=representation',
  }
}

export async function createTestSession(
  studentId: string,
  mode: 'tutor' | 'timed',
  questionCount: number,
  subjectFilter?: string | null,
  deadlineAt?: string | null,
) {
  const env = getEnv()
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/pb_test_sessions`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({
      student_id: studentId,
      mode,
      question_count: questionCount,
      subject_filter: subjectFilter || null,
      deadline_at: deadlineAt || null,
      status: 'active',
    }),
  })
  if (!r.ok) return null
  const rows = (await r.json()) as { id: string }[]
  return rows[0]?.id ?? null
}

export async function recordTestAnswer(input: {
  sessionId: string
  mutationId: string
  itemId: string
  position: number
  pick: number
  isCorrect: boolean | null
}) {
  const env = getEnv()
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/pb_test_answers`, {
    method: 'POST',
    headers: { ...headers(), Prefer: 'resolution=ignore-duplicates,return=minimal' },
    body: JSON.stringify({
      session_id: input.sessionId,
      mutation_id: input.mutationId,
      item_id: input.itemId,
      position: input.position,
      pick: input.pick,
      is_correct: input.isCorrect,
    }),
  })
  return r.ok || r.status === 409
}

export async function completeTestSession(sessionId: string) {
  const env = getEnv()
  await fetch(`${env.SUPABASE_URL}/rest/v1/pb_test_sessions?id=eq.${encodeURIComponent(sessionId)}`, {
    method: 'PATCH',
    headers: { ...headers(), Prefer: 'return=minimal' },
    body: JSON.stringify({
      status: 'completed',
      completed_at: new Date().toISOString(),
    }),
  }).catch(() => null)
}