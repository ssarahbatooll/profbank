import { allocateUniqueUsername } from '@/lib/username-from-email'
import { getEnv } from './env'

export async function allocateUsernameForEmail(email: string, excludeUserId?: string) {
  const env = getEnv()
  const norm = email.trim().toLowerCase()
  return allocateUniqueUsername(norm, async (username) => {
    let q =
      `${env.SUPABASE_URL}/rest/v1/pb_users?username=eq.${encodeURIComponent(username)}&select=id&limit=1`
    if (excludeUserId) q += `&id=neq.${encodeURIComponent(excludeUserId)}`
    const r = await fetch(q, {
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY!,
        Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY!,
      },
    })
    if (!r.ok) return true
    const rows = (await r.json()) as { id: string }[]
    return rows.length > 0
  })
}