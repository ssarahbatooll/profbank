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
]
export const ADMIN_EMAIL = 'arsalanrs005@gmail.com'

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

export function isAdminEmail(email: string | null | undefined): boolean {
  const value = String(email ?? '').trim().toLowerCase()
  if (!value) return false
  if (value === ADMIN_EMAIL) return true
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

export function paymentsClosedResponse() {
  return { error: 'Payments are closed.' }
}
