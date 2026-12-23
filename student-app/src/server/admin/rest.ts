import { getEnv } from '../env'

export async function adminRest<T = unknown>(
  path: string,
  init?: { method?: string; body?: unknown; prefer?: string },
): Promise<T> {
  const env = getEnv()
  const key = env.SUPABASE_SERVICE_ROLE_KEY!
  const method = init?.method ?? (init?.body != null ? 'POST' : 'GET')
  const headers: Record<string, string> = {
    apikey: key,
    Authorization: 'Bearer ' + key,
    'Content-Type': 'application/json',
  }
  if (init?.prefer) headers.Prefer = init.prefer
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/${path}`, {
    method,
    headers,
    body:
      init?.body != null && method !== 'GET' ? JSON.stringify(init.body) : undefined,
  })
  if (!r.ok) {
    const text = await r.text()
    throw new Error(text || `Admin database request failed (${r.status})`)
  }
  const text = await r.text()
  return (text ? JSON.parse(text) : null) as T
}

export async function adminRpc<T = unknown>(fn: string, body: unknown): Promise<T> {
  const env = getEnv()
  const key = env.SUPABASE_SERVICE_ROLE_KEY!
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: {
      apikey: key,
      Authorization: 'Bearer ' + key,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })
  if (!r.ok) throw new Error(await r.text())
  const text = await r.text()
  return (text ? JSON.parse(text) : null) as T
}