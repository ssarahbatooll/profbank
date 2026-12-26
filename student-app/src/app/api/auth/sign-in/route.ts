import { AppError } from '@/lib/engine'
import { getEnv, supabaseConfigured } from '@/server/env'
import { clearSessionCookie, setRefreshCookie, setSessionCookie } from '@/server/session'
import { startUserSession } from '@/server/study'
import { passwordGrant } from '@/server/supabase-admin-fetch'
import { resolveEmailForStudentId } from '@/server/supabase'
import { loadPbProfile, redirectAfterAuth } from '@/server/auth-finalize'
import { isAdminEmail, isAllowedSignInEmailNow, SIGNIN_CLOSED_MESSAGE } from '@/server/private-access'
import { NextResponse } from 'next/server'

export async function POST(req: Request) {
  try {
    if (!supabaseConfigured() || !getEnv().SESSION_SECRET) {
      throw new AppError('Server auth is not fully configured.')
    }
    const type = req.headers.get('content-type') ?? ''
    let login = ''
    let password = ''
    let destination = 'study'
    if (type.includes('application/json')) {
      const json = await req.json()
      login = String(json.email ?? json.studentId ?? '').trim()
      password = String(json.password ?? '')
      destination = String(json.destination ?? 'study')
    } else {
      const form = await req.formData()
      login = String(form.get('email') ?? form.get('studentId') ?? '').trim()
      password = String(form.get('password') ?? '')
      destination = String(form.get('destination') ?? 'study')
    }
    if (!login || !password) throw new AppError('Enter your email and password.')

    const email = await resolveEmailForStudentId(login)
    if (!email) throw new AppError('No account found for that email.')
    if (!(await isAllowedSignInEmailNow(email))) throw new AppError(SIGNIN_CLOSED_MESSAGE)

    const auth = await passwordGrant(email, password)
    if ('error' in auth) {
      const err = String(auth.error)
      if (err.includes('email_not_confirmed')) {
        throw new AppError('Email not confirmed. Contact support or register again.')
      }
      if (err.toLowerCase().includes('invalid login')) {
        throw new AppError('Sign in failed. Check your email and password.')
      }
      throw new AppError('Sign in failed. Check your details.')
    }

    const envForBlock = getEnv()
    const blockedRes = await fetch(
      `${envForBlock.SUPABASE_URL}/rest/v1/pb_users?id=eq.${auth.user.id}&select=blocked&limit=1`,
      {
        headers: {
          apikey: envForBlock.SUPABASE_SERVICE_ROLE_KEY!,
          Authorization: 'Bearer ' + envForBlock.SUPABASE_SERVICE_ROLE_KEY!,
        },
      },
    )
    if (blockedRes.ok) {
      const blockedRows = (await blockedRes.json()) as { blocked?: boolean }[]
      if (blockedRows[0]?.blocked) throw new AppError('Account unavailable')
    }

    let sessionId: string
    try {
      sessionId = await startUserSession(auth.user.id, req.headers.get('user-agent'))
    } catch {
      throw new AppError(
        'Account signed in but session could not start. Run database migration 008 (device sessions) on Supabase.',
      )
    }
    await clearSessionCookie()
    await setSessionCookie(auth.user.id, sessionId)
    if (auth.refresh_token) await setRefreshCookie(auth.refresh_token)

    const env = getEnv()
    let redirectTo = '/study'
    let role = 'student'
    let mustChangePassword = false
    const profRes = await fetch(
      `${env.SUPABASE_URL}/rest/v1/pb_users?id=eq.${auth.user.id}&select=role,must_change_password&limit=1`,
      {
        headers: {
          apikey: env.SUPABASE_SERVICE_ROLE_KEY!,
          Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY!,
        },
      },
    )
    if (profRes.ok) {
      const rows = (await profRes.json()) as { role: string; must_change_password?: boolean }[]
      if (rows[0]) {
        role = rows[0].role
        mustChangePassword = !!rows[0].must_change_password
        if (mustChangePassword) {
          redirectTo = '/change-password'
        } else if (destination === 'admin' && isAdminEmail(email) && (role === 'admin' || role === 'superadmin')) {
          redirectTo = '/admin/dashboard'
        } else {
          const profile = await loadPbProfile(auth.user.id)
          if (profile) redirectTo = redirectAfterAuth(profile)
        }
      }
    }
    await fetch(`${env.SUPABASE_URL}/rest/v1/pb_users?id=eq.${auth.user.id}`, {
      method: 'PATCH',
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY!,
        Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY!,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({ last_login_at: new Date().toISOString() }),
    }).catch(() => null)

    const next = new URL(req.url).searchParams.get('next')
    if (!mustChangePassword && next && next.startsWith('/admin') && isAdminEmail(email) && (role === 'admin' || role === 'superadmin')) {
      redirectTo = next
    }

    const accept = req.headers.get('accept') ?? ''
    if (accept.includes('text/html')) {
      return NextResponse.redirect(new URL(redirectTo, req.url), 303)
    }
    return NextResponse.json({
      token: auth.access_token,
      sessionId,
      role,
      mustChangePassword,
      redirectTo,
    })
  } catch (e) {
    const message =
      e instanceof AppError
        ? e.message
        : e instanceof Error
          ? e.message
          : 'Sign in unavailable'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}