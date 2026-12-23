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
  const raw = studentId.trim()
  const id = raw.toLowerCase()
  if (id.includes('@')) return id
  const env = getEnv()
  const key = env.SUPABASE_SERVICE_ROLE_KEY!
  const headers = { apikey: key, Authorization: 'Bearer ' + key }

  const byUsername = await fetch(
    `${env.SUPABASE_URL}/rest/v1/pb_users?username=eq.${encodeURIComponent(id)}&select=id,email&limit=1`,
    { headers },
  )
  let userId: string | null = null
  if (byUsername.ok) {
    const rows = (await byUsername.json()) as { id: string }[]
    userId = rows[0]?.id ?? null
  }
  if (!userId) {
    const byEmail = await fetch(
      `${env.SUPABASE_URL}/rest/v1/pb_users?email=eq.${encodeURIComponent(id)}&select=id&limit=1`,
      { headers },
    )
    if (byEmail.ok) {
      const rows = (await byEmail.json()) as { id: string }[]
      userId = rows[0]?.id ?? null
    }
  }
  if (!userId) return null
  const { adminGetUser } = await import('./supabase-admin-fetch')
  const user = await adminGetUser(userId)
  return user?.email?.toLowerCase() ?? null
}