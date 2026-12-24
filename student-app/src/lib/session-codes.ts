export const SESSION_REVOKED_MESSAGE =
  'This device was signed out. Sign in again to continue.'

export type SessionErrorCode = 'SESSION_REVOKED' | 'SESSION_EXPIRED' | 'SESSION_MISSING' | 'SESSION_MISMATCH'

export function isSessionErrorCode(value: unknown): value is SessionErrorCode {
  return (
    value === 'SESSION_REVOKED' ||
    value === 'SESSION_EXPIRED' ||
    value === 'SESSION_MISSING' ||
    value === 'SESSION_MISMATCH'
  )
}