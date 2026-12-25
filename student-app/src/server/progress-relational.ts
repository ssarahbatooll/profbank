import type { Progress, Test } from '@/lib/engine'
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

type SessionRow = {
  id: string
  mode: string
  started_at: string
  completed_at: string | null
  deadline_at: string | null
  question_count: number
}

type AnswerRow = {
  session_id: string
  item_id: string
  position: number
  pick: number
  is_correct: boolean | null
  answered_at: string
}

/** Completed tests from pb_test_* for dashboard / history (merged on load). */
export async function loadRelationalTests(studentId: string, limit = 20): Promise<Test[]> {
  const env = getEnv()
  const sessRes = await fetch(
    `${env.SUPABASE_URL}/rest/v1/pb_test_sessions?student_id=eq.${encodeURIComponent(studentId)}&status=eq.completed&select=id,mode,started_at,completed_at,deadline_at,question_count&order=completed_at.desc&limit=${limit}`,
    { headers: headers() },
  )
  if (!sessRes.ok) return []
  const sessions = (await sessRes.json()) as SessionRow[]
  if (!sessions.length) return []
  const sessionIds = sessions.map((s) => encodeURIComponent(s.id)).join(',')
  const ansRes = await fetch(
    `${env.SUPABASE_URL}/rest/v1/pb_test_answers?session_id=in.(${sessionIds})&select=session_id,item_id,position,pick,is_correct,answered_at&order=session_id,position`,
    { headers: headers() },
  )
  if (!ansRes.ok) return []
  const grouped = new Map<string, AnswerRow[]>()
  for (const answer of (await ansRes.json()) as AnswerRow[]) {
    const rows = grouped.get(answer.session_id) ?? []
    rows.push(answer)
    grouped.set(answer.session_id, rows)
  }
  const out: Test[] = []
  for (const s of sessions) {
    const answers = grouped.get(s.id) ?? []
    const ids = answers.map((a) => a.item_id)
    out.push({
      sessionId: s.id,
      ids,
      answers: answers.map((a) => ({
        id: a.item_id,
        pick: a.pick,
        ok: !!a.is_correct,
        at: Date.parse(a.answered_at) || undefined,
      })),
      started: Date.parse(s.started_at),
      completedAt: s.completed_at ? Date.parse(s.completed_at) : undefined,
      questionCount: s.question_count,
      until: s.deadline_at ? Date.parse(s.deadline_at) : s.mode === 'timed' ? Date.parse(s.started_at) : 0,
      done: true,
    })
  }
  return out
}

export function mergeRelationalTests(progress: Progress, relational: Test[]): Progress {
  const known = new Set(progress.tests.map((t) => t.sessionId).filter(Boolean))
  const merged = { ...progress, tests: [...progress.tests] }
  for (const t of relational) {
    if (t.sessionId && known.has(t.sessionId)) continue
    if (!t.answers.some((answer) => answer.pick >= 0)) continue
    merged.tests.push(t)
    if (t.sessionId) known.add(t.sessionId)
  }
  // The mutation engine still reads the active round from index zero.
  merged.tests.sort((a, b) => Number(a.done) - Number(b.done) || b.started - a.started)
  return merged
}

export async function getTestSessionDeadlineMs(sessionId: string): Promise<number | null> {
  const env = getEnv()
  const r = await fetch(
    `${env.SUPABASE_URL}/rest/v1/pb_test_sessions?id=eq.${encodeURIComponent(sessionId)}&select=deadline_at,status&limit=1`,
    { headers: headers() },
  )
  if (!r.ok) return null
  const rows = (await r.json()) as { deadline_at: string | null; status: string }[]
  const row = rows[0]
  if (!row || row.status !== 'active' || !row.deadline_at) return null
  const ms = Date.parse(row.deadline_at)
  return Number.isFinite(ms) ? ms : null
}

export function serverTimeExpired(deadlineMs: number) {
  return Date.now() >= deadlineMs
}

export async function completeTestSession(sessionId: string) {
  const env = getEnv()
  const now = new Date().toISOString()
  await fetch(
    `${env.SUPABASE_URL}/rest/v1/pb_test_sessions?id=eq.${encodeURIComponent(sessionId)}&status=eq.active`,
    {
      method: 'PATCH',
      headers: { ...headers(), Prefer: 'return=minimal' },
      body: JSON.stringify({
        status: 'completed',
        completed_at: now,
      }),
    },
  ).catch(() => null)
}