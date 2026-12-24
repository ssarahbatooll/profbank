import { describe, expect, it } from 'vitest'
import { changePasswordError, newPasswordError } from './password-policy'

describe('password policy', () => {
  it('requires a new password of at least 10 characters', () => {
    expect(newPasswordError('short')).toBe('Use at least 10 characters.')
    expect(newPasswordError('longenough1')).toBeNull()
  })

  it('requires the confirmation to match', () => {
    expect(newPasswordError('longenough1', 'different12')).toBe('The new passwords do not match.')
    expect(newPasswordError('longenough1', 'longenough1')).toBeNull()
  })

  it('requires the current password and a different new password', () => {
    expect(changePasswordError('', 'longenough1')).toBe('Enter your current password.')
    expect(changePasswordError('longenough1', 'longenough1')).toBe(
      'Choose a new password that is different from the current one.',
    )
    expect(changePasswordError('oldpassword', 'longenough1', 'longenough1')).toBeNull()
  })
})
