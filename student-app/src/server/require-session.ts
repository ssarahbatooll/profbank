import { SESSION_REVOKED_MESSAGE } from '@/lib/session-codes'
import { getDeviceSessionStatus, validateDeviceSession } from './device-sessions'
import { readSessionCookie, renewSessionCookie } from './session'

export type LockinDocSession = { userId: string; sessionId: string }

export type LockinDocSessionDenial = {
  ok: false
  code: 'SESSION_REVOKED' | 'SESSION_EXPIRED' | 'SESSION_MISSING' | 'SESSION_INVALID' | 'SESSION_UNAVAILABLE'
  message: string
}

export type LockinDocSessionResult =
  | ({ ok: true } & LockinDocSession)
  | LockinDocSessionDenial

/** Signed-in student/staff: httpOnly pb_session + live device session (not Supabase JWT). */
export async function requireLockinDocSessionDetailed(): Promise<LockinDocSessionResult> {
  const session = await readSessionCookie()
  if (!session?.sid) {
    return { ok: false, code: 'SESSION_MISSING', message: 'Sign in again.' }
  }
  const status = await getDeviceSessionStatus(session.uid, session.sid)
  if (status === 'active') {
    void renewSessionCookie(session.uid, session.sid)
    return { ok: true, userId: session.uid, sessionId: session.sid }
  }
  if (status === 'revoked') {
    return {
      ok: false,
      code: 'SESSION_REVOKED',
      message: SESSION_REVOKED_MESSAGE,
    }
  }
  if (status === 'expired') {
    void renewSessionCookie(session.uid, session.sid)
    return { ok: true, userId: session.uid, sessionId: session.sid }
  }
  if (status === 'unavailable') {
    return {
      ok: false,
      code: 'SESSION_UNAVAILABLE',
      message: 'Connection problem. Try again in a moment.',
    }
  }
  return { ok: false, code: 'SESSION_INVALID', message: 'Sign in again.' }
}

export async function requireLockinDocSession(): Promise<LockinDocSession | null> {
  const r = await requireLockinDocSessionDetailed()
  return r.ok ? { userId: r.userId, sessionId: r.sessionId } : null
}

/** Study runner validates device sid again; used when cookie exists but row was revoked mid-request. */
export async function assertActiveDeviceSession(userId: string, sessionId: string) {
  const ok = await validateDeviceSession(userId, sessionId)
  if (!ok) {
    const status = await getDeviceSessionStatus(userId, sessionId)
    if (status === 'revoked') throw new SessionRevokedError()
    throw new SessionInvalidError()
  }
}

export class SessionRevokedError extends Error {
  code = 'SESSION_REVOKED' as const
  constructor() {
    super(SESSION_REVOKED_MESSAGE)
    this.name = 'SessionRevokedError'
  }
}

export class SessionInvalidError extends Error {
  code = 'SESSION_INVALID' as const
  constructor() {
    super('Sign in again.')
    this.name = 'SessionInvalidError'
  }
}