import { getEnv } from './env'

function headers() {
  const env = getEnv()
  const key = env.SUPABASE_SERVICE_ROLE_KEY!
  return {
    apikey: key,
    Authorization: 'Bearer ' + key,
    'Content-Type': 'application/json',
    Prefer: 'return=representation',
  }
}

export async function createDeviceSession(userId: string, userAgent?: string | null) {
  const env = getEnv()
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/pb_create_device_session`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ uid: userId, agent: userAgent ?? null, ttl_days: 90 }),
  })
  if (!r.ok) throw new Error('Could not start device session')
  const text = await r.text()
  let sid: string
  try {
    sid = JSON.parse(text) as string
  } catch {
    sid = text.replace(/^"|"$/g, '').trim()
  }
  if (!/^[0-9a-f-]{36}$/i.test(sid)) throw new Error('Invalid device session')
  return sid
}

export type DeviceSessionStatus = 'active' | 'revoked' | 'expired' | 'missing' | 'foreign'

export async function getDeviceSessionStatus(
  userId: string,
  sessionId: string,
): Promise<DeviceSessionStatus> {
  const env = getEnv()
  const r = await fetch(
    `${env.SUPABASE_URL}/rest/v1/pb_device_sessions?id=eq.${encodeURIComponent(sessionId)}&select=user_id,revoked_at,expires_at&limit=1`,
    { headers: headers() },
  )
  if (!r.ok) return 'missing'
  const rows = (await r.json()) as {
    user_id: string
    revoked_at: string | null
    expires_at: string
  }[]
  const row = rows[0]
  if (!row) return 'missing'
  if (row.user_id !== userId) return 'foreign'
  if (row.revoked_at) return 'revoked'
  if (Date.parse(row.expires_at) <= Date.now()) return 'expired'
  return 'active'
}

export async function validateDeviceSession(userId: string, sessionId: string) {
  const env = getEnv()
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/pb_validate_device_session`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ uid: userId, sid: sessionId }),
  })
  if (!r.ok) return false
  const text = await r.text()
  return text === 'true'
}

export async function touchDeviceSession(sessionId: string) {
  const env = getEnv()
  await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/pb_touch_device_session`, {
    method: 'POST',
    headers: { ...headers(), Prefer: 'return=minimal' },
    body: JSON.stringify({ sid: sessionId, ttl_days: 90 }),
  }).catch(() => null)
}

export async function revokeDeviceSession(userId: string, sessionId: string) {
  const env = getEnv()
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/pb_revoke_device_session`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ uid: userId, sid: sessionId }),
  })
  if (!r.ok) return false
  const text = await r.text()
  return text === 'true'
}

export async function revokeAllDeviceSessions(userId: string) {
  const env = getEnv()
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/pb_revoke_all_device_sessions`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ uid: userId }),
  })
  if (!r.ok) throw new Error('Could not revoke sessions')
  const text = await r.text()
  return Number(text || 0)
}

export type DeviceSessionRow = {
  id: string
  created_at: string
  last_seen_at: string
  expires_at: string
  user_agent: string | null
  label: string | null
}

export async function listDeviceSessions(userId: string) {
  const env = getEnv()
  const q =
    'user_id=eq.' +
    encodeURIComponent(userId) +
    '&revoked_at=is.null&expires_at=gt.' +
    encodeURIComponent(new Date().toISOString()) +
    '&select=id,created_at,last_seen_at,expires_at,user_agent,label&order=last_seen_at.desc'
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/pb_device_sessions?${q}`, {
    headers: headers(),
  })
  if (!r.ok) return []
  return (await r.json()) as DeviceSessionRow[]
}