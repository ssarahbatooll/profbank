import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { validateDeviceSession } from '../device-sessions'
import { readSessionCookie } from '../session'
import { supabaseConfigured } from '../env'
import { isAdminEmail, isAllowedSignInEmail } from '../private-access'
import { hasPermission, isStaffRole, type Permission } from './permissions'
import { adminRest } from './rest'

export type AdminUser = {
  id: string
  username: string
  full_name: string | null
  email: string | null
  college: string
  exam: string
  role: string
  blocked: boolean
  plan: string
  expires: string | null
  must_change_password: boolean
  session_generation: number
}

export type AdminContext = {
  user: AdminUser
}

async function loadUser(uid: string): Promise<AdminUser | null> {
  const rows = await adminRest<AdminUser[]>(
    `pb_users?id=eq.${encodeURIComponent(uid)}&select=*&limit=1`,
  )
  return rows[0] ?? null
}

export async function getAdminContext(): Promise<AdminContext | null> {
  if (!supabaseConfigured()) return null
  const session = await readSessionCookie()
  if (!session) return null
  const user = await loadUser(session.uid)
  if (!user || user.blocked || !isStaffRole(user.role) || !isAllowedSignInEmail(user.email) || !isAdminEmail(user.email)) return null
  const valid = await validateDeviceSession(session.uid, session.sid)
  if (!valid) return null
  return { user }
}

export async function requireAdmin(permission?: Permission): Promise<AdminContext> {
  const ctx = await getAdminContext()
  if (!ctx) redirect('/admin/login')
  if (permission && !hasPermission(ctx.user.role, permission)) {
    redirect('/admin/dashboard?denied=1')
  }
  return ctx
}

const STUDY_VIEW = 'pb_admin_study_view'

export async function setAdminStudyViewCookie(on: boolean) {
  const jar = await cookies()
  if (on) {
    jar.set(STUDY_VIEW, '1', {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 8,
    })
  } else {
    jar.delete(STUDY_VIEW)
  }
}

export async function hasAdminStudyViewCookie(): Promise<boolean> {
  const jar = await cookies()
  return jar.get(STUDY_VIEW)?.value === '1'
}