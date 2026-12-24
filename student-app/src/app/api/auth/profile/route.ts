import { loadPbProfile } from '@/server/auth-finalize'
import { requireLockinDocSession } from '@/server/require-session'
import { adminGetUser } from '@/server/supabase-admin-fetch'
import { NextResponse } from 'next/server'

export async function GET() {
  const session = await requireLockinDocSession()
  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 })

  const authUser = await adminGetUser(session.userId)
  const profile = await loadPbProfile(session.userId)
  if (!profile) return NextResponse.json({ error: 'Profile not found.' }, { status: 404 })

  return NextResponse.json({
    email: authUser?.email,
    profileComplete: profile.profile_complete !== false,
    role: profile.role,
  })
}