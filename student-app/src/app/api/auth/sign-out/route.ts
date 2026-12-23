import { clearSessionCookie } from '@/server/session'
import { createServiceClient } from '@/server/supabase'
import { NextResponse } from 'next/server'

async function signOut() {
  await clearSessionCookie()
  try {
    const sb = createServiceClient()
    await sb.auth.signOut({ scope: 'global' })
  } catch {
    /* service client may not have user session */
  }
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