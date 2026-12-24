import { AppError } from '@/lib/engine'
import { changePasswordError } from '@/lib/password-policy'
import { assertAllowlistedPasswordUser, clearMustChangePassword } from '@/server/password-update'
import { isSameOriginMutation } from '@/server/same-origin-request'
import { requireLockinDocSession } from '@/server/require-session'
import { adminUpdatePassword, passwordGrant } from '@/server/supabase-admin-fetch'
import { NextResponse } from 'next/server'

export async function POST(req: Request) {
  try {
    if (!isSameOriginMutation(req)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const session = await requireLockinDocSession()
    if (!session) throw new AppError('Sign in required.')

    const body = (await req.json()) as {
      currentPassword?: string
      newPassword?: string
      confirmPassword?: string
    }
    const currentPassword = String(body.currentPassword ?? '')
    const newPassword = String(body.newPassword ?? '')
    const confirmPassword = body.confirmPassword === undefined ? undefined : String(body.confirmPassword)
    const policyError = changePasswordError(currentPassword, newPassword, confirmPassword)
    if (policyError) throw new AppError(policyError)

    const email = await assertAllowlistedPasswordUser(session.userId)
    const grant = await passwordGrant(email, currentPassword)
    if ('error' in grant) throw new AppError('Current password is incorrect.')

    await adminUpdatePassword(session.userId, newPassword)
    await clearMustChangePassword(session.userId)
    return NextResponse.json({ ok: true, message: 'Password updated.' })
  } catch (e) {
    const message = e instanceof AppError ? e.message : e instanceof Error ? e.message : 'Could not update the password.'
    const status = message === 'Sign in required.' ? 401 : 400
    return NextResponse.json({ error: message }, { status })
  }
}
