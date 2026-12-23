import { AppError } from '@/lib/engine'
import { loadPbProfile } from '@/server/auth-finalize'
import { getEnv } from '@/server/env'
import { NextResponse } from 'next/server'
import { z } from 'zod'

const schema = z.object({
  username: z.string().regex(/^[a-z0-9_]{3,24}$/),
  fullName: z.string().min(2).max(80),
  college: z.enum(['DIMC', 'DMC']),
  exam: z.string().regex(/^\d{4}-\d\d-\d\d$/),
})

export async function POST(req: Request) {
  try {
    const token = req.headers.get('authorization')?.replace(/^Bearer /, '')
    if (!token) throw new AppError('Sign in required.')

    const body = schema.parse(await req.json())
    const env = getEnv()
    const userRes = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY!,
        Authorization: 'Bearer ' + token,
      },
    })
    if (!userRes.ok) throw new AppError('Sign in again.')
    const user = (await userRes.json()) as { id: string; email?: string }

    const profile = await loadPbProfile(user.id)
    if (!profile) throw new AppError('Profile not found.')
    if (profile.profile_complete !== false) {
      return NextResponse.json({ ok: true, redirectTo: '/study' })
    }

    const existing = await fetch(
      `${env.SUPABASE_URL}/rest/v1/pb_users?username=eq.${encodeURIComponent(body.username.toLowerCase())}&id=neq.${user.id}&select=id&limit=1`,
      {
        headers: {
          apikey: env.SUPABASE_SERVICE_ROLE_KEY!,
          Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY!,
        },
      },
    )
    const taken = (await existing.json()) as { id: string }[]
    if (taken.length) throw new AppError('That Student ID is already taken.')

    const patch = await fetch(`${env.SUPABASE_URL}/rest/v1/pb_users?id=eq.${user.id}`, {
      method: 'PATCH',
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY!,
        Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY!,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        username: body.username.toLowerCase(),
        full_name: body.fullName.trim(),
        college: body.college,
        exam: body.exam,
        email: user.email?.toLowerCase() ?? null,
        profile_complete: true,
      }),
    })
    if (!patch.ok) throw new AppError('Could not save profile.')

    await fetch(`${env.SUPABASE_URL}/auth/v1/admin/users/${user.id}`, {
      method: 'PUT',
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY!,
        Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY!,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        user_metadata: {
          username: body.username.toLowerCase(),
          full_name: body.fullName.trim(),
          college: body.college,
          exam: body.exam,
        },
      }),
    }).catch(() => null)

    const role = profile.role
    const redirectTo =
      role === 'admin' || role === 'superadmin' ? '/admin/dashboard' : '/onboarding'

    return NextResponse.json({ ok: true, redirectTo })
  } catch (e) {
    const message = e instanceof AppError ? e.message : 'Could not save profile'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}