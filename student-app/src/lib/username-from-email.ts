/** Internal display handle — students sign in with email only. */

export function baseUsernameFromEmail(email: string): string {
  const local = email
    .split('@')[0]
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
  let base = local.slice(0, 22) || 'student'
  if (base.length < 3) base = `u_${base}`.slice(0, 24)
  return base.slice(0, 24)
}

export async function allocateUniqueUsername(
  email: string,
  lookupTaken: (username: string) => Promise<boolean>,
  excludeUsername?: string,
): Promise<string> {
  const base = baseUsernameFromEmail(email)
  if (excludeUsername && base === excludeUsername) return base
  if (!(await lookupTaken(base))) return base
  for (let n = 2; n < 1000; n++) {
    const suffix = String(n)
    const candidate = `${base.slice(0, 24 - suffix.length)}${suffix}`
    if (!(await lookupTaken(candidate))) return candidate
  }
  return `u_${Date.now().toString(36).slice(-8)}`
}