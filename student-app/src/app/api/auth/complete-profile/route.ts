import { AppError } from '@/lib/engine'
import { loadPbProfile } from '@/server/auth-finalize'
import { requireProfbankSession } from '@/server/require-session'
import { adminGetUser } from '@/server/supabase-admin-fetch'
import { getEnv } from '@/server/env'
import { NextResponse } from 'next/server'
import { z } from 'zod'

const schema = z.object({
  username: z.string().regex(/^[a-z0-9_]{3,24}$/).optional(),
  fullName: z.string().min(2).max(80),
  college: z.enum(['DIMC', 'DMC']),
  exam: z.string().regex(/^\d{4}-\d\d-\d\d$/),
})

export async function POST(req: Request) {
  try {
    const session = await requireProfbankSession()
    if (!session) throw new AppError('Sign in required.')

    const body = schema.parse(await req.json())
    const env = getEnv()
    const authUser = await adminGetUser(session.userId)
    const user = { id: session.userId, email: authUser?.email }

    const profile = await loadPbProfile(user.id)
    if (!profile) throw new AppError('Profile not found.')
    if (profile.profile_complete !== false) {
      return NextResponse.json({ ok: true, redirectTo: '/study' })
    }

    const { allocateUsernameForEmail } = await import('@/server/allocate-username')
    const username =
      body.username?.toLowerCase() ??
      (await allocateUsernameForEmail(user.email ?? '', user.id))

    const existing = await fetch(
      `${env.SUPABASE_URL}/rest/v1/pb_users?username=eq.${encodeURIComponent(username)}&id=neq.${user.id}&select=id&limit=1`,
      {
        headers: {
          apikey: env.SUPABASE_SERVICE_ROLE_KEY!,
          Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY!,
        },
      },
    )
    const taken = (await existing.json()) as { id: string }[]
    if (taken.length) throw new AppError('Could not save your profile. Try again.')

    const patch = await fetch(`${env.SUPABASE_URL}/rest/v1/pb_users?id=eq.${user.id}`, {
      method: 'PATCH',
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY!,
        Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY!,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        username,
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
          username,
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