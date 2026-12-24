export const MIN_PASSWORD_LENGTH = 10
export const MAX_PASSWORD_LENGTH = 72

export function newPasswordError(password: string, confirm?: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) return 'Use at least 10 characters.'
  if (password.length > MAX_PASSWORD_LENGTH) return 'Use at most 72 characters.'
  if (confirm !== undefined && password !== confirm) return 'The new passwords do not match.'
  return null
}

export function changePasswordError(currentPassword: string, newPassword: string, confirm?: string): string | null {
  if (!currentPassword) return 'Enter your current password.'
  const nextError = newPasswordError(newPassword, confirm)
  if (nextError) return nextError
  if (currentPassword === newPassword) return 'Choose a new password that is different from the current one.'
  return null
}
