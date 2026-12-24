import { getEnv } from './env'

function adminHeaders() {
  const env = getEnv()
  const key = env.SUPABASE_SERVICE_ROLE_KEY!
  return {
    apikey: key,
    Authorization: 'Bearer ' + key,
    'Content-Type': 'application/json',
  }
}

export async function adminGetUser(userId: string) {
  const env = getEnv()
  const r = await fetch(`${env.SUPABASE_URL}/auth/v1/admin/users/${userId}`, {
    headers: adminHeaders(),
  })
  if (!r.ok) return null
  return r.json() as Promise<{ email?: string; id: string }>
}

export async function adminConfirmUser(userId: string) {
  const env = getEnv()
  const r = await fetch(`${env.SUPABASE_URL}/auth/v1/admin/users/${userId}`, {
    method: 'PUT',
    headers: adminHeaders(),
    body: JSON.stringify({ email_confirm: true }),
  })
  return r.ok
}

export async function adminUpdatePassword(userId: string, password: string) {
  const env = getEnv()
  const r = await fetch(`${env.SUPABASE_URL}/auth/v1/admin/users/${userId}`, {
    method: 'PUT',
    headers: adminHeaders(),
    body: JSON.stringify({ password }),
  })
  if (!r.ok) {
    const body = (await r.json().catch(() => ({}))) as { msg?: string; error_description?: string; message?: string }
    throw new Error(body.msg || body.error_description || body.message || 'Could not update the password.')
  }
}

export async function updatePasswordWithAccessToken(accessToken: string, password: string) {
  const env = getEnv()
  const anon = env.SUPABASE_ANON_KEY
  if (!anon) throw new Error('SUPABASE_ANON_KEY is not configured')
  const r = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    method: 'PUT',
    headers: {
      apikey: anon,
      Authorization: 'Bearer ' + accessToken,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ password }),
  })
  if (!r.ok) {
    const body = (await r.json().catch(() => ({}))) as { msg?: string; error_description?: string; message?: string }
    throw new Error(body.msg || body.error_description || body.message || 'Could not update the password.')
  }
}

export async function userFromAccessToken(accessToken: string) {
  const env = getEnv()
  const anon = env.SUPABASE_ANON_KEY
  if (!anon) return null
  const r = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    headers: {
      apikey: anon,
      Authorization: 'Bearer ' + accessToken,
    },
  })
  if (!r.ok) return null
  return r.json() as Promise<{ id: string; email?: string }>
}

export async function passwordGrant(email: string, password: string) {
  const env = getEnv()
  const anon = env.SUPABASE_ANON_KEY
  if (!anon) return { error: 'SUPABASE_ANON_KEY is not configured' }
  const r = await fetch(`${env.SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: {
      apikey: anon,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password }),
  })
  const body = await r.json()
  if (!r.ok) {
    const msg = body.msg || body.error_description || body.error || 'Sign in failed'
    return { error: msg as string }
  }
  let userId = body.user?.id as string | undefined
  if (!userId && body.access_token) {
    const env = getEnv()
    const u = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY!,
        Authorization: 'Bearer ' + body.access_token,
      },
    })
    if (u.ok) {
      const profile = await u.json()
      userId = profile.id
    }
  }
  if (!userId) return { error: 'Sign in failed' }
  return {
    access_token: body.access_token as string,
    refresh_token: body.refresh_token as string | undefined,
    user: { id: userId },
  }
}

const refreshInflight = new Map<
  string,
  Promise<{ access_token: string; refresh_token: string } | { error: string }>
>()

export async function refreshAccessToken(refreshToken: string) {
  const pending = refreshInflight.get(refreshToken)
  if (pending) return pending
  const work = (async () => {
    const env = getEnv()
    const anon = env.SUPABASE_ANON_KEY
    if (!anon) return { error: 'SUPABASE_ANON_KEY is not configured' }
    const r = await fetch(`${env.SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
      method: 'POST',
      headers: {
        apikey: anon,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refresh_token: refreshToken }),
    })
    const body = await r.json()
    if (!r.ok) {
      return { error: (body.error_description || body.error || 'Refresh failed') as string }
    }
    return {
      access_token: body.access_token as string,
      refresh_token: (body.refresh_token as string | undefined) ?? refreshToken,
    }
  })().finally(() => {
    refreshInflight.delete(refreshToken)
  })
  refreshInflight.set(refreshToken, work)
  return work
}

export async function adminFindUserByEmail(email: string) {
  const env = getEnv()
  const r = await fetch(
    `${env.SUPABASE_URL}/auth/v1/admin/users?per_page=1&page=1&email=${encodeURIComponent(email)}`,
    { headers: adminHeaders() },
  )
  if (!r.ok) return null
  const body = (await r.json()) as { users?: { id: string; email?: string }[] }
  return body.users?.[0] ?? null
}

export async function adminCreateUser(input: {
  email: string
  password: string
  username: string
  fullName: string
  college: 'DIMC' | 'DMC'
  exam: string
}) {
  const env = getEnv()
  const r = await fetch(`${env.SUPABASE_URL}/auth/v1/admin/users`, {
    method: 'POST',
    headers: adminHeaders(),
    body: JSON.stringify({
      email: input.email,
      password: input.password,
      email_confirm: true,
      user_metadata: {
        username: input.username,
        full_name: input.fullName,
        college: input.college,
        exam: input.exam,
      },
    }),
  })
  const body = await r.json()
  if (!r.ok) {
    throw new Error(body.msg || body.error_description || body.message || 'Create user failed')
  }
  return body as { id: string }
}

export async function rpcStartSession(userId: string) {
  const env = getEnv()
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/pb_start_session`, {
    method: 'POST',
    headers: {
      ...adminHeaders(),
      Prefer: 'return=representation',
    },
    body: JSON.stringify({ uid: userId }),
  })
  if (!r.ok) throw new Error('Session start failed')
  const text = await r.text()
  return Number(text ? JSON.parse(text) : 0)
}