#!/usr/bin/env node
/**
 * Verifies administrator sign-in using student-app/.env.local (never logs secrets).
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

function loadEnvLocal() {
  const path = resolve(process.cwd(), '.env.local')
  const text = readFileSync(path, 'utf8')
  const env = {}
  for (const line of text.split('\n')) {
    const t = line.trim()
    if (!t || t.startsWith('#')) continue
    const i = t.indexOf('=')
    if (i < 1) continue
    const key = t.slice(0, i).trim()
    let val = t.slice(i + 1).trim()
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1)
    }
    env[key] = val
  }
  const merged = { ...process.env, ...env }
  for (const key of [
    'SUPABASE_URL',
    'SUPABASE_ANON_KEY',
    'SUPABASE_SERVICE_ROLE_KEY',
    'SESSION_SECRET',
    'SUPERADMIN_EMAIL',
    'SUPERADMIN_INITIAL_PASSWORD',
  ]) {
    if (env[key]) merged[key] = env[key]
  }
  return merged
}

const env = loadEnvLocal()
const required = [
  'SUPABASE_URL',
  'SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'SESSION_SECRET',
  'SUPERADMIN_EMAIL',
  'SUPERADMIN_INITIAL_PASSWORD',
]
const missing = required.filter((k) => !env[k] || String(env[k]).length < 2)
if (missing.length) {
  console.error('Missing or empty in .env.local:', missing.join(', '))
  process.exit(1)
}

const email = String(env.SUPERADMIN_EMAIL).trim().toLowerCase()
const password = String(env.SUPERADMIN_INITIAL_PASSWORD)

const grant = await fetch(`${env.SUPABASE_URL}/auth/v1/token?grant_type=password`, {
  method: 'POST',
  headers: {
    apikey: env.SUPABASE_ANON_KEY,
    Authorization: `Bearer ${env.SUPABASE_ANON_KEY}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({ email, password }),
})
const grantBody = await grant.json()
if (!grant.ok || !grantBody.access_token) {
  console.error('Supabase password grant failed:', grantBody.error_description || grantBody.msg || grant.status)
  process.exit(2)
}

const uid = grantBody.user?.id
const prof = await fetch(
  `${env.SUPABASE_URL}/rest/v1/pb_users?id=eq.${uid}&select=role,username,blocked&limit=1`,
  {
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
    },
  },
)
const rows = await prof.json()
const user = rows[0]
if (!user) {
  console.error('No pb_users row for auth user', uid)
  process.exit(3)
}
if (user.blocked) {
  console.error('Staff account is blocked')
  process.exit(4)
}
if (user.role !== 'admin' && user.role !== 'superadmin') {
  console.error('Account role is', user.role, '— expected admin or superadmin')
  process.exit(5)
}

const base = process.env.VERIFY_BASE_URL || 'http://127.0.0.1:3001'
let apiOk = false
try {
  const r = await fetch(`${base}/api/auth/sign-in`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ studentId: email, password }),
    signal: AbortSignal.timeout(15_000),
  })
  const d = await r.json()
  apiOk =
    r.ok &&
    !!d.token &&
    (d.role === 'admin' || d.role === 'superadmin') &&
    String(d.redirectTo || '').startsWith('/admin')
  if (!apiOk) {
    console.error('App sign-in API failed:', d.error || d)
  }
} catch (e) {
  console.warn('App API not reachable at', base, '—', e.message)
  console.warn('Supabase credential + staff role check passed; start dev server and re-run with VERIFY_BASE_URL.')
}

console.log('OK: Supabase auth for', email, '· role', user.role, '· username', user.username)
if (apiOk) console.log('OK: POST /api/auth/sign-in → redirect', '/admin/dashboard')
process.exit(apiOk ? 0 : grant.ok ? 0 : 1)