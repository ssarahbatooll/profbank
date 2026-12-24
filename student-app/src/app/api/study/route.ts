import { AppError } from '@/lib/engine'
import { SESSION_REVOKED_MESSAGE } from '@/lib/session-codes'
import { getDeviceSessionStatus, touchDeviceSession } from '@/server/device-sessions'
import { SessionRevokedError } from '@/server/require-session'
import { jsonSessionDenied } from '@/server/session-response'
import { readSessionCookie, renewSessionCookie } from '@/server/session'
import { isAllowedSignInEmail } from '@/server/private-access'
import { loadStudyUser, runStudy, type StudyBody } from '@/server/study'
import { releaseStudySlot, tryAcquireStudySlot } from '@/server/study-limit'
import { NextResponse } from 'next/server'

export const preferredRegion = 'dub1'

export async function POST(req: Request) {
  let slotUser = ''
  let slotOp = ''
  let held = false
  try {
    const body = (await req.json()) as StudyBody
    if (body.guest === true) {
      return NextResponse.json(
        { error: 'Create a free account to use the Profbank demo.' },
        { status: 400 },
      )
    }
    const authStarted = Date.now()
    const session = await readSessionCookie()
    if (!session?.sid) {
      return jsonSessionDenied({ ok: false, code: 'SESSION_MISSING', message: 'Sign in again.' })
    }
    const [status, user] = await Promise.all([
      getDeviceSessionStatus(session.uid, session.sid),
      loadStudyUser(session.uid),
    ])
    if (status === 'revoked') {
      return jsonSessionDenied({
        ok: false,
        code: 'SESSION_REVOKED',
        message: SESSION_REVOKED_MESSAGE,
      })
    }
    if (status === 'expired') {
      return jsonSessionDenied({
        ok: false,
        code: 'SESSION_EXPIRED',
        message: 'Your session expired. Sign in again.',
      })
    }
    if (status !== 'active' || !user) {
      return jsonSessionDenied({ ok: false, code: 'SESSION_INVALID', message: 'Sign in again.' })
    }
    if (!isAllowedSignInEmail(user.email) || user.blocked) {
      return jsonSessionDenied({ ok: false, code: 'SESSION_INVALID', message: 'This account cannot sign in.' })
    }
    void renewSessionCookie(session.uid, session.sid)
    slotUser = session.uid
    slotOp = String(body.op ?? '')
    if (!tryAcquireStudySlot(slotUser, slotOp)) {
      return NextResponse.json(
        { error: 'Profbank is busy. Try again in a moment.', code: 'SERVICE_UNAVAILABLE' },
        { status: 503, headers: { 'Retry-After': '1', 'Cache-Control': 'no-store' } },
      )
    }
    held = true
    const authMs = Date.now() - authStarted
    const started = Date.now()
    const result = await runStudy(body, {
      userId: session.uid,
      deviceSessionId: session.sid,
      user,
    })
    void touchDeviceSession(session.sid)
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
  } finally {
    if (held) releaseStudySlot(slotUser, slotOp)
  }
}
