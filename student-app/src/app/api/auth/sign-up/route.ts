import { AppError } from '@/lib/engine'
import { getEnv, supabaseConfigured } from '@/server/env'
import { setRefreshCookie, setSessionCookie } from '@/server/session'
import { startUserSession } from '@/server/study'
import {
  adminConfirmUser,
  passwordGrant,
} from '@/server/supabase-admin-fetch'
import { createServiceClient } from '@/server/supabase'
import { appOrigin } from '@/server/supabase-server'
import { NextResponse } from 'next/server'
import { z } from 'zod'

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(10),
  confirmPassword: z.string().min(10),
  username: z.string().regex(/^[a-z0-9_]{3,24}$/).optional(),
  fullName: z.string().min(2).max(80),
  college: z.enum(['DIMC', 'DMC']),
  exam: z.string().regex(/^\d{4}-\d\d-\d\d$/),
  guestProgress: z.record(z.string(), z.unknown()).optional(),
})

export async function POST(req: Request) {
  try {
    if (!supabaseConfigured() || !getEnv().SESSION_SECRET) {
      throw new AppError('Server auth is not fully configured.')
    }
    const raw = await req.json()
    const b = schema.parse(raw)
    if (b.password !== b.confirmPassword) {
      throw new AppError('Passwords do not match.')
    }

    const email = b.email.toLowerCase()
    const { allocateUsernameForEmail } = await import('@/server/allocate-username')
    const username = b.username?.toLowerCase() ?? (await allocateUsernameForEmail(email))

    const sb = createServiceClient()
    const origin = appOrigin(req)
    const { data, error } = await sb.auth.signUp({
      email,
      password: b.password,
      options: {
        data: {
          username,
          full_name: b.fullName,
          college: b.college,
          exam: b.exam,
        },
        emailRedirectTo: `${origin}/verify-account?status=verified`,
      },
    })
    if (error || !data.user) {
      throw new AppError(error?.message ?? 'Registration failed.')
    }

    await adminConfirmUser(data.user.id)

    const session =
      data.session ??
      (await passwordGrant(b.email.toLowerCase(), b.password))
    if ('error' in session) {
      return NextResponse.json({
        ok: true,
        message: 'Account created. Verify your Profbank account using the email we sent, then sign in.',
        redirectTo: '/verify-account?status=email_sent',
      })
    }

    const token = 'access_token' in session ? session.access_token : data.session!.access_token
    const refreshToken =
      'refresh_token' in session
        ? session.refresh_token
        : data.session?.refresh_token
    const userId = 'user' in session ? session.user.id : data.user.id
    const sessionId = await startUserSession(userId, req.headers.get('user-agent'))

    if (b.guestProgress && typeof b.guestProgress === 'object') {
      const { loadDemoPoolItems } = await import('@/server/demo/pool')
      const { mergeGuestProgress } = await import('@/lib/merge-guest-progress')
      const pool = await loadDemoPoolItems()
      const allowed = new Set(pool.map((q) => q.id))
      const merged = mergeGuestProgress(
        { tests: [], notes: {}, flags: [], cards: [], tasks: [] },
        b.guestProgress as import('@/lib/engine').Progress,
        allowed,
      )
      const env = getEnv()
      await fetch(`${env.SUPABASE_URL}/rest/v1/pb_users?id=eq.${userId}`, {
        method: 'PATCH',
        headers: {
          apikey: env.SUPABASE_SERVICE_ROLE_KEY!,
          Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY!,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({ progress: merged, demo_onboarded: false }),
      })
      const { logDemoEvent } = await import('@/server/demo/events')
      void logDemoEvent('registration_completed', { userId, meta: { mergedAttempts: merged.tests.length } })
    }

    await setSessionCookie(userId, sessionId)
    if (refreshToken) await setRefreshCookie(refreshToken)
    return NextResponse.json({ token, sessionId, redirectTo: '/onboarding' })
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: 'Check all registration fields.' }, { status: 400 })
    }
    const message = e instanceof AppError ? e.message : 'Registration unavailable'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}