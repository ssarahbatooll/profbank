import { describe, expect, it } from 'vitest'
import { hasPermission, permissionsForRole } from './permissions'

describe('admin permissions', () => {
  it('grants superadmin full access', () => {
    expect(hasPermission('superadmin', 'system.settings')).toBe(true)
    expect(hasPermission('superadmin', 'system.team')).toBe(true)
  })

  it('restricts admin from superadmin-only areas', () => {
    expect(hasPermission('admin', 'system.settings')).toBe(false)
    expect(hasPermission('admin', 'students.read')).toBe(true)
    expect(hasPermission('admin', 'business.pricing')).toBe(false)
  })

  it('denies students', () => {
    expect(permissionsForRole('student')).toEqual([])
  })
})