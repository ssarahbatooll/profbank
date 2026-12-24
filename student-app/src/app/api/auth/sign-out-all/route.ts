import { AppError } from '@/lib/engine'
import { revokeAllDeviceSessions } from '@/server/device-sessions'
import { clearSessionCookie, readSessionCookie } from '@/server/session'
import { passwordGrant } from '@/server/supabase-admin-fetch'
import { resolveEmailForStudentId } from '@/server/supabase'
import { isSameOriginMutation } from '@/server/same-origin-request'
import { NextResponse } from 'next/server'

export async function POST(req: Request) {
  try {
    if (!isSameOriginMutation(req)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const session = await readSessionCookie()
    if (!session) throw new AppError('Sign in first.')

    const body = (await req.json().catch(() => ({}))) as {
      password?: string
      studentId?: string
    }
    if (body.password && body.studentId) {
      const email = await resolveEmailForStudentId(String(body.studentId).trim())
      if (!email) throw new AppError('Account not found.')
      const auth = await passwordGrant(email, body.password)
      if ('error' in auth || auth.user.id !== session.uid) {
        throw new AppError('Password incorrect.')
      }
    }

    await revokeAllDeviceSessions(session.uid)
    await clearSessionCookie()
    return NextResponse.json({ ok: true })
  } catch (e) {
    const message = e instanceof AppError ? e.message : 'Could not sign out all devices'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}