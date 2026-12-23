export type AdminRole = 'student' | 'admin' | 'superadmin'

export const PERMISSIONS = [
  'overview.dashboard',
  'overview.analytics',
  'students.read',
  'students.write',
  'students.export',
  'academics.questions',
  'academics.import',
  'business.subscriptions',
  'business.payments',
  'business.pricing',
  'medai.manage',
  'community.moderate',
  'community.announcements',
  'community.support',
  'system.team',
  'system.audit',
  'system.health',
  'system.settings',
] as const

export type Permission = (typeof PERMISSIONS)[number]

const ADMIN: Permission[] = [
  'overview.dashboard',
  'overview.analytics',
  'students.read',
  'students.write',
  'students.export',
  'academics.questions',
  'academics.import',
  'business.subscriptions',
  'business.payments',
  'community.moderate',
  'community.announcements',
  'community.support',
]

const SUPERADMIN: Permission[] = [...PERMISSIONS]

export function permissionsForRole(role: string): Permission[] {
  if (role === 'superadmin') return SUPERADMIN
  if (role === 'admin') return ADMIN
  return []
}

export function hasPermission(role: string, permission: Permission): boolean {
  return permissionsForRole(role).includes(permission)
}

export function isStaffRole(role: string): boolean {
  return role === 'admin' || role === 'superadmin'
}