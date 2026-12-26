import { getEnv } from '../env'
import { adminRest } from './rest'

async function countTable(table: string, filter = ''): Promise<number | null> {
  const env = getEnv()
  const key = env.SUPABASE_SERVICE_ROLE_KEY!
  const q = filter ? `${filter}` : ''
  const r = await fetch(
    `${env.SUPABASE_URL}/rest/v1/${table}?select=id&${q}`,
    {
      method: 'GET',
      headers: {
        apikey: key,
        Authorization: 'Bearer ' + key,
        Prefer: 'count=exact',
        Range: '0-0',
      },
    },
  )
  if (!r.ok) return null
  const cr = r.headers.get('content-range')
  if (!cr) return null
  const total = cr.split('/')[1]
  return total ? Number(total) : 0
}

export async function getDashboardStats() {
  const now = new Date().toISOString()
  const [
    totalStudents,
    suspended,
    standardPaid,
    medaiPaid,
    demoUsers,
    expiredPaid,
    paymentsMonth,
    aiToday,
    aiTotal,
    publishedItems,
    inactiveItems,
    openReports,
    openTickets,
    pendingPayments,
    sourceArchive,
    answersToday,
    testsCompletedToday,
  ] = await Promise.all([
    countTable('pb_users', 'role=eq.student'),
    countTable('pb_users', 'role=eq.student&blocked=eq.true'),
    countTable(
      'pb_users',
      'role=eq.student&blocked=eq.false&plan=eq.standard&expires=gt.' + now,
    ),
    countTable(
      'pb_users',
      'role=eq.student&blocked=eq.false&plan=eq.medai&expires=gt.' + now,
    ),
    countTable('pb_users', 'role=eq.student&blocked=eq.false&plan=eq.demo'),
    countTable(
      'pb_users',
      'role=eq.student&blocked=eq.false&plan=in.(standard,medai)&expires=lte.' + now,
    ),
    sumPaymentsThisMonth(),
    countTable('pb_usage', 'created=gte.' + startOfToday()),
    countTable('pb_usage'),
    countTable('pb_items', 'active=eq.true'),
    countTable('pb_items', 'active=eq.false'),
    countTable('pb_question_reports', 'status=eq.new'),
    countTable('pb_support_tickets', 'status=eq.open'),
    countTable(
      'pb_manual_payment_submissions',
      'status=eq.awaiting_verification',
    ),
    countTable('pb_source_records'),
    countTable('pb_test_answers', 'answered_at=gte.' + startOfToday()),
    countTable('pb_test_sessions', 'completed_at=gte.' + startOfToday()),
  ])

  const medaiSettings = await getSetting('medai')
  const microSpent = await sumAiMicro()
  const budgetMicro = Number(medaiSettings?.global_budget_usd_micro ?? 5_000_000)

  const registered = totalStudents
  const standard = standardPaid
  const medai = medaiPaid
  const demo = demoUsers

  return {
    students: {
      registered: registered ?? null,
      paying: standard != null && medai != null ? standard + medai : null,
      standard: standard ?? null,
      medai: medai ?? null,
      demo: demo ?? null,
      expiredPaid: expiredPaid ?? null,
      suspended: suspended ?? null,
    },
    revenue: paymentsMonth,
    engagement: {
      answersLoggedToday: answersToday ?? 0,
      testsCompletedToday: testsCompletedToday ?? 0,
    },
    questionBank: {
      published: publishedItems ?? 0,
      unpublished: inactiveItems ?? 0,
      reportedOpen: openReports ?? 0,
      sourceArchive: sourceArchive ?? 0,
    },
    medai: {
      requestsToday: aiToday ?? 0,
      requestsTotal: aiTotal ?? 0,
      spentUsdMicro: microSpent,
      budgetUsdMicro: budgetMicro,
      paused: Boolean(medaiSettings?.paused),
    },
    attention: {
      pendingPayments: pendingPayments ?? 0,
      openReports: openReports ?? 0,
      openSupport: openTickets ?? 0,
    },
    schemaReady: registered !== null,
    loadErrors:
      registered === null
        ? ['Could not load student counts from the database.']
        : undefined,
  }
}

function startOfToday() {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d.toISOString()
}

async function sumPaymentsThisMonth() {
  const start = new Date()
  start.setDate(1)
  start.setHours(0, 0, 0, 0)
  try {
    const rows = await adminRest<{ amount: number }[]>(
      `pb_payments?select=amount&created=gte.${start.toISOString()}`,
    )
    return rows.reduce((s, r) => s + (r.amount ?? 0), 0)
  } catch {
    return 0
  }
}

async function sumAiMicro() {
  try {
    const rows = await adminRest<{ micro_usd: number }[]>('pb_usage?select=micro_usd')
    return rows.reduce((s, r) => s + (r.micro_usd ?? 0), 0)
  } catch {
    return 0
  }
}

export async function getSetting(key: string) {
  try {
    const rows = await adminRest<{ value: Record<string, unknown> }[]>(
      `pb_platform_settings?key=eq.${encodeURIComponent(key)}&select=value&limit=1`,
    )
    return rows[0]?.value ?? null
  } catch {
    return null
  }
}

export type StudentRow = {
  id: string
  username: string
  full_name: string | null
  email: string | null
  college: string
  exam: string
  plan: string
  expires: string | null
  blocked: boolean
  created_at: string
  last_active_at: string | null
  last_login_at: string | null
}

function later(a: string | null | undefined, b: string | null | undefined) {
  if (!a) return b ?? null
  if (!b) return a
  return Date.parse(a) >= Date.parse(b) ? a : b
}

async function authLastSignIn(): Promise<Map<string, string>> {
  const env = getEnv()
  const key = env.SUPABASE_SERVICE_ROLE_KEY!
  const found = new Map<string, string>()
  for (let page = 1; page <= 20; page++) {
    const r = await fetch(`${env.SUPABASE_URL}/auth/v1/admin/users?page=${page}&per_page=200`, {
      headers: { apikey: key, Authorization: 'Bearer ' + key },
    })
    if (!r.ok) break
    const body = (await r.json()) as { users?: { id: string; last_sign_in_at?: string | null }[] }
    const users = body.users ?? []
    for (const user of users) {
      if (user.last_sign_in_at) found.set(user.id, user.last_sign_in_at)
    }
    if (users.length < 200) break
  }
  return found
}

async function sessionTimes(ids: string[]) {
  const login = new Map<string, string>()
  const seen = new Map<string, string>()
  if (!ids.length) return { login, seen }
  const rows = await adminRest<{ user_id: string; created_at: string; last_seen_at: string }[]>(
    `pb_device_sessions?user_id=in.(${ids.join(',')})&select=user_id,created_at,last_seen_at`,
  )
  for (const row of rows) {
    login.set(row.user_id, later(login.get(row.user_id), row.created_at) ?? row.created_at)
    seen.set(row.user_id, later(seen.get(row.user_id), row.last_seen_at) ?? row.last_seen_at)
  }
  return { login, seen }
}

async function practiceTimes(ids: string[]) {
  const seen = new Map<string, string>()
  if (!ids.length) return seen
  const rows = await adminRest<{ student_id: string; updated_at: string }[]>(
    `pb_module_progress?student_id=in.(${ids.join(',')})&select=student_id,updated_at`,
  )
  for (const row of rows) {
    seen.set(row.student_id, later(seen.get(row.student_id), row.updated_at) ?? row.updated_at)
  }
  return seen
}

export async function listStudents(opts: {
  q?: string
  college?: string
  plan?: string
  offset?: number
  limit?: number
}) {
  const limit = Math.min(100, opts.limit ?? 50)
  const offset = opts.offset ?? 0
  const parts = ['role=eq.student', 'select=id,username,full_name,email,college,exam,plan,expires,blocked,created_at,last_active_at', `order=username`, `limit=${limit}`, `offset=${offset}`]
  if (opts.college) parts.push(`college=eq.${opts.college}`)
  if (opts.plan) parts.push(`plan=eq.${opts.plan}`)
  if (opts.q && opts.q.trim()) {
    const q = opts.q.trim().replace(/[%_]/g, '')
    parts.push(`or=(username.ilike.%${encodeURIComponent(q)}%,full_name.ilike.%${encodeURIComponent(q)}%,email.ilike.%${encodeURIComponent(q)}%)`)
  }
  const rows = await adminRest<StudentRow[]>(`pb_users?${parts.join('&')}`)
  const ids = rows.map((row) => row.id)
  const [authLogin, sessions, practice] = await Promise.all([
    authLastSignIn().catch(() => new Map<string, string>()),
    sessionTimes(ids).catch(() => ({ login: new Map<string, string>(), seen: new Map<string, string>() })),
    practiceTimes(ids).catch(() => new Map<string, string>()),
  ])
  return rows.map((row) => {
    const lastLogin = later(authLogin.get(row.id), sessions.login.get(row.id))
    const lastActive = later(
      later(row.last_active_at, sessions.seen.get(row.id)),
      practice.get(row.id),
    )
    return { ...row, last_login_at: lastLogin, last_active_at: later(lastActive, lastLogin) }
  })
}

export async function getStudent(id: string) {
  const rows = await adminRest<StudentRow & { progress: unknown; role: string }[]>(
    `pb_users?id=eq.${encodeURIComponent(id)}&select=*&limit=1`,
  )
  return rows[0] ?? null
}

export async function listAudit(limit = 50) {
  return adminRest<Record<string, unknown>[]>(
    `pb_audit_log?select=*&order=created_at.desc&limit=${limit}`,
  )
}