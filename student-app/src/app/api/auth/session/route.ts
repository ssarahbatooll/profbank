import { requireProfbankSessionDetailed } from '@/server/require-session'
import { jsonSessionDenied } from '@/server/session-response'
import { readRefreshCookie, setRefreshCookie } from '@/server/session'
import { refreshAccessToken } from '@/server/supabase-admin-fetch'
import { NextResponse } from 'next/server'

/** Issue a fresh Supabase access token when the Profbank device session is still valid. */
export async function GET() {
  const session = await requireProfbankSessionDetailed()
  if (!session.ok) return jsonSessionDenied(session)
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