import { addAllowedSignInEmail } from '../private-access'
import { adminCreateUser, adminUpdatePassword } from '../supabase-admin-fetch'
import { writeAudit } from './audit'
import type { AdminContext } from './context'
import { hasPermission } from './permissions'
import { adminRest } from './rest'

const USERNAME_RE = /^[a-z0-9._-]{3,32}$/
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const DEFAULT_EXAM = '2027-02-01'
const DEFAULT_EXPIRES = '2028-12-31T00:00:00+00:00'

export type CreateStudentInput = {
  email: string
  password: string
  fullName: string
  username: string
  college: string
  plan: string
}

function requireStudentWrite(ctx: AdminContext) {
  if (!hasPermission(ctx.user.role, 'students.write')) throw new Error('Forbidden')
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase()
}

function normalizeUsername(username: string, fullName: string) {
  const raw = (username || fullName.split(/\s+/)[0] || '').trim().toLowerCase()
  return raw.replace(/[^a-z0-9._-]/g, '')
}

function assertPassword(password: string) {
  if (password.length < 6) throw new Error('Use a password of at least 6 characters.')
  if (password.length > 72) throw new Error('Use a password of at most 72 characters.')
}

async function loadStudent(studentId: string) {
  const rows = await adminRest<
    { id: string; email: string | null; plan: string; expires: string | null; role: string }[]
  >(`pb_users?id=eq.${encodeURIComponent(studentId)}&role=eq.student&select=id,email,plan,expires,role&limit=1`)
  if (!rows[0]) throw new Error('Student not found')
  return rows[0]
}

export async function createStudentAccount(ctx: AdminContext, input: CreateStudentInput) {
  requireStudentWrite(ctx)
  const email = normalizeEmail(input.email)
  const fullName = input.fullName.trim()
  const username = normalizeUsername(input.username, fullName)
  const college = input.college === 'DMC' ? 'DMC' : input.college === 'DIMC' ? 'DIMC' : ''
  const plan = input.plan === 'medai' ? 'medai' : input.plan === 'standard' ? 'standard' : ''
  if (!EMAIL_RE.test(email)) throw new Error('Enter a valid email.')
  if (fullName.length < 2) throw new Error('Enter the student name.')
  if (!USERNAME_RE.test(username)) throw new Error('Use a username of 3 to 32 letters or numbers.')
  if (!college) throw new Error('Choose DIMC or DMC.')
  if (!plan) throw new Error('Choose Standard or Dr Cat.')
  assertPassword(input.password)

  const existingEmail = await adminRest<{ id: string }[]>(
    `pb_users?email=eq.${encodeURIComponent(email)}&select=id&limit=1`,
  )
  if (existingEmail[0]) throw new Error('That email already has an account.')
  const existingUsername = await adminRest<{ id: string }[]>(
    `pb_users?username=eq.${encodeURIComponent(username)}&select=id&limit=1`,
  )
  if (existingUsername[0]) throw new Error('That username is already taken.')

  const created = await adminCreateUser({
    email,
    password: input.password,
    username,
    fullName,
    college,
    exam: DEFAULT_EXAM,
  })

  const profile = {
    username,
    full_name: fullName,
    email,
    college,
    exam: DEFAULT_EXAM,
    role: 'student',
    blocked: false,
    plan,
    expires: DEFAULT_EXPIRES,
    profile_complete: true,
    demo_onboarded: true,
    must_change_password: false,
  }
  const patched = await adminRest<{ id: string }[]>(`pb_users?id=eq.${created.id}`, {
    method: 'PATCH',
    body: profile,
    prefer: 'return=representation',
  })
  if (!patched?.[0]) {
    await adminRest('pb_users', {
      method: 'POST',
      body: { id: created.id, ...profile },
      prefer: 'return=minimal',
    })
  }

  await addAllowedSignInEmail(email)
  await writeAudit(ctx, {
    action: 'student.create',
    target_type: 'student',
    target_id: created.id,
    new_value: { email, username, college, plan },
    reason: 'Created by administrator',
  })
  return { id: created.id, email, username, plan }
}

export async function resetStudentPassword(ctx: AdminContext, studentId: string, password: string) {
  requireStudentWrite(ctx)
  assertPassword(password)
  const student = await loadStudent(studentId)
  await adminUpdatePassword(student.id, password)
  const { revokeAllDeviceSessions } = await import('../device-sessions')
  await revokeAllDeviceSessions(student.id).catch(() => null)
  await writeAudit(ctx, {
    action: 'student.password_reset',
    target_type: 'student',
    target_id: student.id,
    new_value: { email: student.email },
    reason: 'Password reset by administrator',
  })
}

export async function upgradeStudentToDrCat(ctx: AdminContext, studentId: string) {
  if (!hasPermission(ctx.user.role, 'students.write') && !hasPermission(ctx.user.role, 'business.subscriptions')) {
    throw new Error('Forbidden')
  }
  const student = await loadStudent(studentId)
  if (student.plan === 'medai') throw new Error('This account already has Dr Cat.')
  const expires =
    student.expires && Date.parse(student.expires) > Date.now() ? student.expires : DEFAULT_EXPIRES
  await adminRest(`pb_users?id=eq.${student.id}&role=eq.student`, {
    method: 'PATCH',
    body: { plan: 'medai', expires },
    prefer: 'return=minimal',
  })
  await writeAudit(ctx, {
    action: 'student.upgrade_drcat',
    target_type: 'student',
    target_id: student.id,
    previous_value: { plan: student.plan, expires: student.expires },
    new_value: { plan: 'medai', expires },
    reason: 'Upgraded from Standard to Dr Cat',
  })
}
