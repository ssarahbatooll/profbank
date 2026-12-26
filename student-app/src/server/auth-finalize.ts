import { getEnv } from './env'
import { startUserSession } from './study'
import { adminGetUser } from './supabase-admin-fetch'

export type PbProfileRow = {
  id: string
  role: string
  profile_complete?: boolean
  blocked: boolean
  demo_onboarded?: boolean
}

export async function loadPbProfile(userId: string): Promise<PbProfileRow | null> {
  const env = getEnv()
  const r = await fetch(
    `${env.SUPABASE_URL}/rest/v1/pb_users?id=eq.${userId}&select=id,role,profile_complete,blocked,demo_onboarded&limit=1`,
    {
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY!,
        Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY!,
      },
    },
  )
  if (!r.ok) return null
  const rows = (await r.json()) as PbProfileRow[]
  return rows[0] ?? null
}

export async function ensurePbUserAfterOAuth(userId: string, email: string | undefined) {
  let profile = await loadPbProfile(userId)
  if (profile) return profile
  const { isAllowedSignInEmailNow, SIGNUP_CLOSED_MESSAGE } = await import('./private-access')
  if (!(await isAllowedSignInEmailNow(email))) throw new Error(SIGNUP_CLOSED_MESSAGE)

  const authUser = await adminGetUser(userId)
  const name =
    authUser && 'user_metadata' in authUser
      ? String((authUser as { user_metadata?: { full_name?: string; name?: string } }).user_metadata?.full_name ??
          (authUser as { user_metadata?: { name?: string } }).user_metadata?.name ??
          '')
      : ''
  const env = getEnv()
  const username = 'u' + userId.replace(/-/g, '').slice(0, 12)
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/pb_users`, {
    method: 'POST',
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY!,
      Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY!,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify({
      id: userId,
      username,
      full_name: name || email?.split('@')[0] || 'Student',
      email: email?.toLowerCase() ?? null,
      profile_complete: false,
    }),
  })
  if (!r.ok) {
    profile = await loadPbProfile(userId)
    return profile
  }
  return loadPbProfile(userId)
}

export function redirectAfterAuth(profile: PbProfileRow): string {
  if (profile.blocked) throw new Error('Account unavailable')
  if (profile.role === 'admin' || profile.role === 'superadmin') return '/study'
  if (profile.profile_complete === false) return '/complete-profile'
  if (!profile.demo_onboarded) return '/onboarding'
  return '/study'
}

export async function startLockinDocSession(userId: string, userAgent: string | null) {
  return startUserSession(userId, userAgent)
}