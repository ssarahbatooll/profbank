import { revokeDeviceSession } from '@/server/device-sessions'
import { isSameOriginMutation } from '@/server/same-origin-request'
import { clearSessionCookie, readSessionCookie } from '@/server/session'
import { NextResponse } from 'next/server'

async function signOut() {
  const session = await readSessionCookie()
  if (session?.sid) {
    await revokeDeviceSession(session.uid, session.sid).catch(() => null)
  }
  await clearSessionCookie()
}

/** Never revoke sessions on GET (prefetch-safe). */
export async function GET() {
  return NextResponse.json(
    { error: 'Sign out requires an explicit POST.' },
    { status: 405, headers: { Allow: 'POST' } },
  )
}

export async function POST(req: Request) {
  if (!isSameOriginMutation(req)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  await signOut()
  const body = (await req.json().catch(() => ({}))) as { next?: string }
  const next = body.next ?? new URL(req.url).searchParams.get('next')
  if (next && next.startsWith('/')) {
    return NextResponse.json({ ok: true, redirectTo: next })
  }
  return NextResponse.json({ ok: true })
}