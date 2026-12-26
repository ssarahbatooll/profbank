import { requireLockinDocSession } from '@/server/require-session'
import { adminGetUser } from '@/server/supabase-admin-fetch'
import { getEnv } from '@/server/env'
import { NextResponse } from 'next/server'

export async function GET() {
  const session = await requireLockinDocSession()
  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 })

  const authUser = await adminGetUser(session.userId)
  const env = getEnv()
  const r = await fetch(
    `${env.SUPABASE_URL}/rest/v1/pb_users?id=eq.${session.userId}&select=role,profile_complete,full_name,college,exam&limit=1`,
    {
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY!,
        Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY!,
      },
    },
  )
  if (!r.ok) return NextResponse.json({ error: 'Profile not found.' }, { status: 404 })
  const rows = (await r.json()) as {
    role: string
    profile_complete?: boolean
    full_name?: string | null
    college?: string | null
    exam?: string | null
  }[]
  const profile = rows[0]
  if (!profile) return NextResponse.json({ error: 'Profile not found.' }, { status: 404 })

  return NextResponse.json({
    email: authUser?.email,
    profileComplete: profile.profile_complete !== false,
    role: profile.role,
    fullName: profile.full_name ?? '',
    college: profile.college === 'DMC' ? 'DMC' : 'DIMC',
    exam: profile.exam ?? '2027-02-01',
  })
}