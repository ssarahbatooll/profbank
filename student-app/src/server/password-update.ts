import { AppError } from '@/lib/engine'
import { getEnv } from '@/server/env'
import { isAllowedSignInEmailNow, SIGNIN_CLOSED_MESSAGE } from '@/server/private-access'
import { adminGetUser } from '@/server/supabase-admin-fetch'

export async function assertAllowlistedPasswordUser(userId: string) {
  const authUser = await adminGetUser(userId)
  const email = String(authUser?.email ?? '').trim().toLowerCase()
  if (!email || !(await isAllowedSignInEmailNow(email))) throw new AppError(SIGNIN_CLOSED_MESSAGE)

  const env = getEnv()
  const profileRes = await fetch(
    `${env.SUPABASE_URL}/rest/v1/pb_users?id=eq.${userId}&select=blocked&limit=1`,
    {
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY!,
        Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY!,
      },
    },
  )
  if (profileRes.ok) {
    const rows = (await profileRes.json()) as { blocked?: boolean }[]
    if (rows[0]?.blocked) throw new AppError('Account unavailable')
  }
  return email
}

export async function clearMustChangePassword(userId: string) {
  const env = getEnv()
  await fetch(`${env.SUPABASE_URL}/rest/v1/pb_users?id=eq.${userId}`, {
    method: 'PATCH',
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY!,
      Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY!,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify({ must_change_password: false }),
  }).catch(() => null)
}
