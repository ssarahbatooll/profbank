import { getEnv, supabaseConfigured } from '@/server/env'
import { resolveEmailForStudentId } from '@/server/supabase'
import { isAllowedSignInEmailNow } from '@/server/private-access'
import { appOrigin } from '@/server/supabase-server'
import { NextResponse } from 'next/server'

export async function POST(req: Request) {
  if (!supabaseConfigured()) {
    return NextResponse.json({ error: 'Not configured' }, { status: 503 })
  }
  const body = (await req.json()) as { email?: string; studentId?: string }
  const email = await resolveEmailForStudentId(String(body.email ?? body.studentId ?? ''))
  if (!email || !(await isAllowedSignInEmailNow(email))) {
    return NextResponse.json({ ok: true })
  }
  const env = getEnv()
  const redirectTo = `${appOrigin(req)}/reset-password`
  await fetch(`${env.SUPABASE_URL}/auth/v1/recover?redirect_to=${encodeURIComponent(redirectTo)}`, {
    method: 'POST',
    headers: {
      apikey: env.SUPABASE_ANON_KEY!,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, redirect_to: redirectTo }),
  })
  return NextResponse.json({
    ok: true,
    message: 'If an account exists, password reset instructions have been sent.',
  })
}