import { createClient } from '@supabase/supabase-js'
import { getEnv, supabaseConfigured } from './env'

export function createServiceClient() {
  const env = getEnv()
  if (!supabaseConfigured(env)) {
    throw new Error('Supabase is not configured')
  }
  return createClient(env.SUPABASE_URL!, env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

export async function resolveEmailForStudentId(studentId: string): Promise<string | null> {
  const id = studentId.trim().toLowerCase()
  if (id.includes('@')) return id
  const env = getEnv()
  const key = env.SUPABASE_SERVICE_ROLE_KEY!
  const r = await fetch(
    `${env.SUPABASE_URL}/rest/v1/pb_users?username=eq.${encodeURIComponent(id)}&select=id&limit=1`,
    { headers: { apikey: key, Authorization: 'Bearer ' + key } },
  )
  if (!r.ok) return null
  const rows = (await r.json()) as { id: string }[]
  if (!rows[0]) return null
  const { adminGetUser } = await import('./supabase-admin-fetch')
  const user = await adminGetUser(rows[0].id)
  return user?.email ?? null
}