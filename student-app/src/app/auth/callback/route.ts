import { ensurePbUserAfterOAuth, startLockinDocSession } from '@/server/auth-finalize'
import { isAllowedSignInEmailNow, SIGNIN_CLOSED_MESSAGE } from '@/server/private-access'
import { applySessionCookie } from '@/server/session'
import { appOrigin, createSupabaseRouteClient } from '@/server/supabase-server'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  const origin = appOrigin(request)
  const url = new URL(request.url)
  const code = url.searchParams.get('code')
  const oauthError = url.searchParams.get('error_description') ?? url.searchParams.get('error')

  if (oauthError) {
    return NextResponse.redirect(
      `${origin}/verify-account?status=error&message=${encodeURIComponent(oauthError)}`,
    )
  }
  if (!code) {
    return NextResponse.redirect(`${origin}/?error=missing_code`)
  }

  const next = url.searchParams.get('next')
  const completePath = `/auth/complete${next ? `?next=${encodeURIComponent(next)}` : ''}`
  const response = NextResponse.redirect(`${origin}${completePath}`)

  const supabase = createSupabaseRouteClient(request, response)
  const { error } = await supabase.auth.exchangeCodeForSession(code)
  if (error) {
    return NextResponse.redirect(
      `${origin}/verify-account?status=error&message=${encodeURIComponent(error.message)}`,
    )
  }

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.redirect(`${origin}/?error=no_user`)
  }
  if (!(await isAllowedSignInEmailNow(user.email))) {
    return NextResponse.redirect(
      `${origin}/verify-account?status=error&message=${encodeURIComponent(SIGNIN_CLOSED_MESSAGE)}`,
    )
  }
  const google =
    user.app_metadata?.provider === 'google' ||
    (user.identities ?? []).some((identity) => identity.provider === 'google')
  if (google) {
    return NextResponse.redirect(`${origin}/?error=google_closed`)
  }

  try {
    const profile = await ensurePbUserAfterOAuth(user.id, user.email)
    if (!profile) throw new Error('Profile could not be created.')
    const sessionId = await startLockinDocSession(user.id, request.headers.get('user-agent'))
    applySessionCookie(response, user.id, sessionId)
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Sign-in failed'
    return NextResponse.redirect(
      `${origin}/verify-account?status=error&message=${encodeURIComponent(msg)}`,
    )
  }

  return response
}