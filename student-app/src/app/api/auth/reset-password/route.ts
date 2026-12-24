import { AppError } from '@/lib/engine'
import { newPasswordError } from '@/lib/password-policy'
import { assertAllowlistedPasswordUser, clearMustChangePassword } from '@/server/password-update'
import { isSameOriginMutation } from '@/server/same-origin-request'
import { createSupabaseRouteClient } from '@/server/supabase-server'
import { updatePasswordWithAccessToken, userFromAccessToken } from '@/server/supabase-admin-fetch'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  try {
    if (!isSameOriginMutation(req)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const body = (await req.json()) as {
      accessToken?: string
      code?: string
      newPassword?: string
      confirmPassword?: string
    }
    const newPassword = String(body.newPassword ?? '')
    const confirmPassword = body.confirmPassword === undefined ? undefined : String(body.confirmPassword)
    const policyError = newPasswordError(newPassword, confirmPassword)
    if (policyError) throw new AppError(policyError)

    let accessToken = String(body.accessToken ?? '').trim()
    const code = String(body.code ?? '').trim()
    const response = NextResponse.json({ ok: true, message: 'Password updated. Sign in with the new password.' })

    if (!accessToken && code) {
      const supabase = createSupabaseRouteClient(req, response)
      const { data, error } = await supabase.auth.exchangeCodeForSession(code)
      if (error || !data.session?.access_token) throw new AppError('This reset link is invalid or has expired.')
      accessToken = data.session.access_token
    }
    if (!accessToken) throw new AppError('This reset link is invalid or has expired.')

    const user = await userFromAccessToken(accessToken)
    if (!user?.id) throw new AppError('This reset link is invalid or has expired.')
    await assertAllowlistedPasswordUser(user.id)
    await updatePasswordWithAccessToken(accessToken, newPassword)
    await clearMustChangePassword(user.id)
    return response
  } catch (e) {
    const message = e instanceof AppError ? e.message : e instanceof Error ? e.message : 'Could not update the password.'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}
