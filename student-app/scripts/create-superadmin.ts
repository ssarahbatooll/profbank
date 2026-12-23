/**
 * Provision primary superadmin (idempotent). Requires .env.local with service role.
 * NEVER commit passwords. Remove SUPERADMIN_INITIAL_PASSWORD after first run.
 */
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'

function loadEnvLocal() {
  const p = resolve(process.cwd(), '.env.local')
  if (!existsSync(p)) return
  for (const line of readFileSync(p, 'utf8').split('\n')) {
    const t = line.trim()
    if (!t || t.startsWith('#')) continue
    const i = t.indexOf('=')
    if (i < 0) continue
    const key = t.slice(0, i)
    let val = t.slice(i + 1)
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1)
    }
    const forceFromFile = new Set([
      'SUPERADMIN_EMAIL',
      'SUPERADMIN_INITIAL_PASSWORD',
      'SUPERADMIN_USERNAME',
      'SUPABASE_URL',
      'SUPABASE_SERVICE_ROLE_KEY',
    ])
    if (forceFromFile.has(key) || process.env[key] === undefined) process.env[key] = val
  }
}

loadEnvLocal()

const email = (process.env.SUPERADMIN_EMAIL ?? 'arsalanrs005@gmail.com').trim().toLowerCase()
const password = process.env.SUPERADMIN_INITIAL_PASSWORD
const confirmPromote = process.env.SUPERADMIN_PROMOTE_CONFIRM === 'yes'
const url = process.env.SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!url || !key) {
  console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local')
  process.exit(1)
}
if (!password || password.length < 12) {
  console.error('Set SUPERADMIN_INITIAL_PASSWORD (min 12 chars) in .env.local only for provisioning.')
  process.exit(1)
}

const headers = {
  apikey: key,
  Authorization: 'Bearer ' + key,
  'Content-Type': 'application/json',
}

async function main() {
  const username =
    process.env.SUPERADMIN_USERNAME ??
    (email.split('@')[0].replace(/[^a-z0-9_]/g, '').slice(0, 24) || 'arsalan')

  let authUser: { id: string } | null = null
  const list = await fetch(
    `${url}/auth/v1/admin/users?per_page=1&page=1&email=${encodeURIComponent(email)}`,
    { headers },
  )
  if (list.ok) {
    const data = (await list.json()) as { users?: { id: string }[] }
    authUser = data.users?.[0] ?? null
  }

  if (!authUser) {
    const prof = await fetch(
      `${url}/rest/v1/pb_users?role=eq.superadmin&select=id&limit=1`,
      { headers },
    )
    if (prof.ok) {
      const rows = (await prof.json()) as { id: string }[]
      if (rows[0]) authUser = { id: rows[0].id }
    }
  }

  if (!authUser) {
    const create = await fetch(`${url}/auth/v1/admin/users`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          username,
          full_name: 'Arsalan',
          college: 'DIMC',
          exam: '2026-12-01',
        },
      }),
    })
    const body = await create.json()
    if (!create.ok) {
      console.error('Auth create failed:', body.msg || body.error_description || body)
      process.exit(1)
    }
    authUser = { id: body.id as string }
    console.log('Created auth user', authUser.id)
  } else {
    console.log('Auth user already exists', authUser.id)
    if (!confirmPromote) {
      console.log('If promoting an existing account, set SUPERADMIN_PROMOTE_CONFIRM=yes')
    }
    const reset = process.env.SUPERADMIN_RESET_PASSWORD === 'yes'
    const syncBody: Record<string, unknown> = { email, email_confirm: true }
    if (reset) syncBody.password = password
    const syncAuth = await fetch(`${url}/auth/v1/admin/users/${authUser.id}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(syncBody),
    })
    if (!syncAuth.ok) {
      console.error('Auth sync failed:', await syncAuth.text())
      process.exit(1)
    }
    if (reset) {
      console.log('Password reset to SUPERADMIN_INITIAL_PASSWORD (remove from env after login)')
    } else {
      console.log('Auth email synced to SUPERADMIN_EMAIL')
    }
  }

  const profileRes = await fetch(
    `${url}/rest/v1/pb_users?id=eq.${authUser.id}&select=id,role,username&limit=1`,
    { headers },
  )
  const profiles = (await profileRes.json()) as { id: string; role: string; username: string }[]
  if (!profiles[0]) {
    console.error('Profile row missing — ensure auth trigger pb_register ran or insert profile manually.')
    process.exit(1)
  }

  const patch = await fetch(`${url}/rest/v1/pb_users?id=eq.${authUser.id}`, {
    method: 'PATCH',
    headers: { ...headers, Prefer: 'return=representation' },
    body: JSON.stringify({
      role: 'superadmin',
      email,
      full_name: 'Arsalan',
      plan: 'medai',
      blocked: false,
      must_change_password: true,
      expires: new Date(Date.now() + 1000 * 86400000 * 365).toISOString(),
    }),
  })
  if (!patch.ok) {
    console.error('Profile update failed:', await patch.text())
    process.exit(1)
  }
  const updated = await patch.json()
  console.log('Superadmin ready:', updated[0]?.username, updated[0]?.role, authUser.id)
  console.log('Remove SUPERADMIN_INITIAL_PASSWORD from .env.local and change password on first login.')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})