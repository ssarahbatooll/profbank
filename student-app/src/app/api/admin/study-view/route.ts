import { getAdminContext, setAdminStudyViewCookie } from '@/server/admin/context'
import { isSameOriginMutation } from '@/server/same-origin-request'
import { NextResponse } from 'next/server'

export async function GET() {
  return NextResponse.json(
    { error: 'Use POST to open or leave the student app view.' },
    { status: 405, headers: { Allow: 'POST' } },
  )
}

export async function POST(req: Request) {
  if (!isSameOriginMutation(req)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  const body = (await req.json().catch(() => ({}))) as { action?: string }
  if (body.action === 'leave') {
    await setAdminStudyViewCookie(false)
    return NextResponse.json({ ok: true, redirectTo: '/admin/dashboard' })
  }
  const ctx = await getAdminContext()
  if (!ctx) {
    return NextResponse.json({ error: 'Sign in again.' }, { status: 401 })
  }
  await setAdminStudyViewCookie(true)
  return NextResponse.json({ ok: true, redirectTo: '/study' })
}