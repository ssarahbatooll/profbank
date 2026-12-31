const DEFAULT_ALLOWED = [
  'ssarahbatooll@gmail.com',
  'arsalanrs005@gmail.com',
  'arsalanr839@gmail.com',
  'va500ke@gmail.com',
  'umsahahmedkirmani@gmail.com',
  'syedatahiyashah@gmail.com',
  'nabiapirzada1@gmail.com',
  'sidratuliman12@gmail.com',
  'bhattimahnoor56@gmail.com',
  'gullkakar98@gmail.com',
  'azk4395@gmail.com',
  'ayeshacookie6@gmail.com',
  'aniqamazhar1@gmail.com',
  'taimoorfaheem@gmail.com',
]
export const ADMIN_EMAIL = 'arsalanrs005@gmail.com'
export const ADMIN_EMAILS = [ADMIN_EMAIL, 'ssarahbatooll@gmail.com']
export const COMMUNITY_ADMIN_EMAIL = 'ssarahbatooll@gmail.com'

export const SIGNUP_CLOSED_MESSAGE = 'Registration is closed.'
export const SIGNIN_CLOSED_MESSAGE = 'This account cannot sign in.'

export function allowedSignInEmails(): string[] {
  const raw = process.env.PRIVATE_ACCESS_EMAILS?.trim()
  const listed = raw
    ? raw.split(',').map((value) => value.trim().toLowerCase()).filter(Boolean)
    : DEFAULT_ALLOWED
  if (process.env.NODE_ENV === 'test' || process.env.PB_E2E_ISOLATED === '1') {
    return [...new Set([...listed, 'pb.practice.e2e@example.test'])]
  }
  return listed
}

export function isCommunityAdminEmail(email: string | null | undefined): boolean {
  return String(email ?? '').trim().toLowerCase() === COMMUNITY_ADMIN_EMAIL
}

export function isAdminEmail(email: string | null | undefined): boolean {
  const value = String(email ?? '').trim().toLowerCase()
  if (!value) return false
  if (ADMIN_EMAILS.includes(value)) return true
  if (
    (process.env.NODE_ENV === 'test' || process.env.PB_E2E_ISOLATED === '1') &&
    value.endsWith('@example.test')
  ) {
    return true
  }
  return false
}

export function isAllowedSignInEmail(email: string | null | undefined): boolean {
  const value = String(email ?? '').trim().toLowerCase()
  if (!value) return false
  if (allowedSignInEmails().includes(value)) return true
  if (
    (process.env.NODE_ENV === 'test' || process.env.PB_E2E_ISOLATED === '1') &&
    value.endsWith('@example.test')
  ) {
    return true
  }
  return false
}

const ACCESS_SETTING_KEY = 'private_access'
const EXTRA_ACCESS_TTL_MS = 30_000
let extraAccessCache: { at: number; emails: string[] } | null = null

function normalizeEmail(email: string | null | undefined): string {
  return String(email ?? '').trim().toLowerCase()
}

async function readExtraAllowedEmails(): Promise<string[]> {
  if (extraAccessCache && Date.now() - extraAccessCache.at < EXTRA_ACCESS_TTL_MS) {
    return extraAccessCache.emails
  }
  try {
    const { getEnv, supabaseConfigured } = await import('./env')
    if (!supabaseConfigured()) return []
    const env = getEnv()
    const r = await fetch(
      `${env.SUPABASE_URL}/rest/v1/pb_platform_settings?key=eq.${ACCESS_SETTING_KEY}&select=value&limit=1`,
      {
        headers: {
          apikey: env.SUPABASE_SERVICE_ROLE_KEY!,
          Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY!,
        },
      },
    )
    if (!r.ok) return extraAccessCache?.emails ?? []
    const rows = (await r.json()) as { value?: { emails?: unknown } }[]
    const emails = rows[0]?.value?.emails
    const next = Array.isArray(emails)
      ? emails.map((value) => normalizeEmail(String(value))).filter(Boolean)
      : []
    extraAccessCache = { at: Date.now(), emails: next }
    return next
  } catch {
    return extraAccessCache?.emails ?? []
  }
}

export async function isAllowedSignInEmailNow(email: string | null | undefined): Promise<boolean> {
  if (isAllowedSignInEmail(email)) return true
  const value = normalizeEmail(email)
  if (!value) return false
  return (await readExtraAllowedEmails()).includes(value)
}

export async function addAllowedSignInEmail(email: string): Promise<void> {
  const value = normalizeEmail(email)
  if (!value) throw new Error('Enter a valid email.')
  if (isAllowedSignInEmail(value)) return
  const { getEnv } = await import('./env')
  const env = getEnv()
  const current = await readExtraAllowedEmails()
  if (current.includes(value)) return
  extraAccessCache = null
  const emails = [...new Set([...current, value])]
  const headers = {
    apikey: env.SUPABASE_SERVICE_ROLE_KEY!,
    Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY!,
    'Content-Type': 'application/json',
  }
  const existing = await fetch(
    `${env.SUPABASE_URL}/rest/v1/pb_platform_settings?key=eq.${ACCESS_SETTING_KEY}&select=key&limit=1`,
    { headers },
  )
  const rows = existing.ok ? ((await existing.json()) as { key: string }[]) : []
  const body = {
    key: ACCESS_SETTING_KEY,
    value: { emails },
    updated_at: new Date().toISOString(),
  }
  const write = rows.length
    ? await fetch(`${env.SUPABASE_URL}/rest/v1/pb_platform_settings?key=eq.${ACCESS_SETTING_KEY}`, {
        method: 'PATCH',
        headers: { ...headers, Prefer: 'return=minimal' },
        body: JSON.stringify({ value: body.value, updated_at: body.updated_at }),
      })
    : await fetch(`${env.SUPABASE_URL}/rest/v1/pb_platform_settings`, {
        method: 'POST',
        headers: { ...headers, Prefer: 'return=minimal' },
        body: JSON.stringify(body),
      })
  if (!write.ok) throw new Error('Could not allow this email to sign in.')
}

export function paymentsClosedResponse() {
  return { error: 'Payments are closed.' }
}
