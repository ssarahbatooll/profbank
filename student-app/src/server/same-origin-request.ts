function originsMatch(left: string, right: string) {
  if (left === right) return true
  try {
    const a = new URL(left)
    const b = new URL(right)
    const local = new Set(['localhost', '127.0.0.1'])
    return a.protocol === b.protocol && a.port === b.port && local.has(a.hostname) && local.has(b.hostname)
  } catch {
    return false
  }
}

/** Reject obvious cross-site mutation attempts (logout, admin view toggle, etc.). */
export function isSameOriginMutation(req: Request): boolean {
  const self = new URL(req.url).origin
  const origin = req.headers.get('origin')
  if (origin) {
    try {
      return originsMatch(new URL(origin).origin, self)
    } catch {
      return false
    }
  }
  const referer = req.headers.get('referer')
  if (referer) {
    try {
      return originsMatch(new URL(referer).origin, self)
    } catch {
      return false
    }
  }
  const site = req.headers.get('sec-fetch-site')
  if (site === 'cross-site') return false
  return true
}