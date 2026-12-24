import { validateDeviceSession } from './device-sessions'
import { readSessionCookie } from './session'

export type ProfbankSession = { userId: string; sessionId: string }

/** Signed-in student/staff: httpOnly pb_session + live device session (not Supabase JWT). */
export async function requireProfbankSession(): Promise<ProfbankSession | null> {
  const session = await readSessionCookie()
  if (!session?.sid) return null
  const ok = await validateDeviceSession(session.uid, session.sid)
  if (!ok) return null
  return { userId: session.uid, sessionId: session.sid }
}