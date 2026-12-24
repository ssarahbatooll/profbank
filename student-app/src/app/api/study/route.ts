import { AppError } from '@/lib/engine'
import { touchDeviceSession } from '@/server/device-sessions'
import {
  requireProfbankSessionDetailed,
  SessionRevokedError,
} from '@/server/require-session'
import { jsonSessionDenied } from '@/server/session-response'
import { runStudy, type StudyBody } from '@/server/study'
import { NextResponse } from 'next/server'

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as StudyBody
    if (body.guest === true) {
      return NextResponse.json(
        { error: 'Create a free account to use the Profbank demo.' },
        { status: 400 },
      )
    }
    const authStarted = Date.now()
    const profbank = await requireProfbankSessionDetailed()
    if (!profbank.ok) return jsonSessionDenied(profbank)
    const authMs = Date.now() - authStarted
    const started = Date.now()
    const result = await runStudy(body, {
      userId: profbank.userId,
      deviceSessionId: profbank.sessionId,
    })
    void touchDeviceSession(profbank.sessionId)
    const elapsed = Date.now() - started
    return NextResponse.json(result, {
      headers: {
        'Cache-Control': 'no-store',
        'Server-Timing': `auth;dur=${authMs}, study;dur=${elapsed}`,
      },
    })
  } catch (e) {
    if (e instanceof SessionRevokedError) {
      return NextResponse.json(
        { error: e.message, code: 'SESSION_REVOKED' },
        { status: 409 },
      )
    }
    const message =
      e instanceof AppError || (e instanceof Error && (e as Error & { safe?: boolean }).safe)
        ? (e as Error).message
        : 'Connection problem. Try again in a moment.'
    const status = e instanceof AppError ? 400 : 503
    return NextResponse.json(
      { error: message, code: status === 503 ? 'SERVICE_UNAVAILABLE' : undefined },
      { status },
    )
  }
}