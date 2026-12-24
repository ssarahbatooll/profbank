import { requireProfbankSession } from '@/server/require-session'
import { readRefreshCookie, setRefreshCookie } from '@/server/session'
import { refreshAccessToken } from '@/server/supabase-admin-fetch'
import { NextResponse } from 'next/server'

/** Issue a fresh Supabase access token when the Profbank device session is still valid. */
export async function GET() {
  const session = await requireProfbankSession()
  if (!session) {
    return NextResponse.json({ error: 'Sign in again.' }, { status: 401 })
  }
  const refresh = await readRefreshCookie()
  if (!refresh) {
    return NextResponse.json({ ok: true, userId: session.userId })
  }
  const tokens = await refreshAccessToken(refresh)
  if ('error' in tokens) {
    return NextResponse.json({ ok: true, userId: session.userId })
  }
  await setRefreshCookie(tokens.refresh_token)
  return NextResponse.json({
    ok: true,
    userId: session.userId,
    accessToken: tokens.access_token,
  })
}