import { loadPbProfile } from '@/server/auth-finalize'
import { getEnv } from '@/server/env'
import { NextResponse } from 'next/server'

export async function GET(req: Request) {
  const token = req.headers.get('authorization')?.replace(/^Bearer /, '')
  if (!token) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 })

  const env = getEnv()
  const userRes = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY!,
      Authorization: 'Bearer ' + token,
    },
  })
  if (!userRes.ok) return NextResponse.json({ error: 'Sign in again.' }, { status: 401 })
  const user = await userRes.json()
  const profile = await loadPbProfile(user.id)
  if (!profile) return NextResponse.json({ error: 'Profile not found.' }, { status: 404 })

  return NextResponse.json({
    email: user.email,
    profileComplete: profile.profile_complete !== false,
    role: profile.role,
  })
}