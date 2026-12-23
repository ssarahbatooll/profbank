import { revokeDeviceSession } from '@/server/device-sessions'
import { clearSessionCookie, readSessionCookie } from '@/server/session'
import { NextResponse } from 'next/server'

async function signOut() {
  const session = await readSessionCookie()
  if (session?.sid) {
    await revokeDeviceSession(session.uid, session.sid).catch(() => null)
  }
  await clearSessionCookie()
}

export async function GET(req: Request) {
  await signOut()
  const next = new URL(req.url).searchParams.get('next') || '/'
  return NextResponse.redirect(new URL(next, req.url))
}

export async function POST(req: Request) {
  await signOut()
  const next = new URL(req.url).searchParams.get('next')
  if (next) return NextResponse.redirect(new URL(next, req.url))
  return NextResponse.json({ ok: true })
}