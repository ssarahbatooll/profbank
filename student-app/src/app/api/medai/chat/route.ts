import { AppError } from '@/lib/engine'
import { requireLockinDocSessionDetailed, SessionRevokedError } from '@/server/require-session'
import { jsonSessionDenied } from '@/server/session-response'
import { getEnv } from '@/server/env'
import { runMedaiChat } from '@/server/medai/run'
import { appendMedaiTurn, historyForModel, loadMedaiThread } from '@/server/medai/history'
import type { MedaiTutorMode } from '@/server/medai/modes'
import { NextResponse } from 'next/server'
import { z } from 'zod'

const schema = z.object({
  questionId: z.string().min(1).max(120).optional(),
  text: z.string().min(1).max(2000),
  mode: z.string().optional(),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(4000),
      }),
    )
    .max(12)
    .optional(),
  progress: z.record(z.string(), z.unknown()).optional(),
})

const MODES = new Set<string>([
  'explain_question',
  'explain_options',
  'simplify',
  'deep_understanding',
  'clinical_reasoning',
  'compare_conditions',
  'high_yield',
  'flashcard',
  'viva',
  'test_understanding',
  'follow_up',
  'read_stem',
  'one_hint',
  'why_choice',
  'roman_urdu',
])

async function loadUser(userId: string) {
  const env = getEnv()
  const r = await fetch(
    `${env.SUPABASE_URL}/rest/v1/pb_users?id=eq.${encodeURIComponent(userId)}&select=id,plan,expires,college,exam,demo_medai_used,progress,blocked&limit=1`,
    {
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY!,
        Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY!,
      },
    },
  )
  if (!r.ok) return null
  const rows = await r.json()
  return rows[0] as {
    id: string
    plan: string
    expires: string | null
    college?: string
    exam?: string
    demo_medai_used?: number
    progress?: import('@/lib/engine').Progress
    blocked?: boolean
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireLockinDocSessionDetailed()
    if (!session.ok) return jsonSessionDenied(session)

    const body = schema.parse(await req.json())
    const user = await loadUser(session.userId)
    if (!user || user.blocked) {
      return NextResponse.json({ error: 'Account unavailable.' }, { status: 403 })
    }

    const mode =
      body.mode && MODES.has(body.mode) ? (body.mode as MedaiTutorMode) : undefined

    const saved = await loadMedaiThread(session.userId, { questionId: body.questionId ?? null }).catch(() => null)
    const history = saved ? historyForModel(saved.messages) : body.history

    const result = await runMedaiChat({
      user,
      questionId: body.questionId ?? null,
      message: body.text,
      mode,
      progress: user.progress,
      history,
    })

    const thread = await appendMedaiTurn({
      userId: session.userId,
      questionId: body.questionId ?? null,
      prompt: body.text,
      reply: result.reply,
      mode,
    }).catch(() => null)

    return NextResponse.json(
      { ...result, threadId: thread?.id ?? saved?.thread.id ?? null },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  } catch (e) {
    if (e instanceof SessionRevokedError) {
      return NextResponse.json(
        { error: e.message, code: 'SESSION_REVOKED' },
        { status: 409 },
      )
    }
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid Dr Cat request.' }, { status: 400 })
    }
    const message =
      e instanceof AppError
        ? e.message
        : e instanceof Error
          ? e.message
          : 'Dr Cat is temporarily unavailable. You can continue studying normally.'
    return NextResponse.json({ error: message }, { status: e instanceof AppError ? 400 : 503 })
  }
}