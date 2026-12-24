/** Reject obvious cross-site mutation attempts (logout, admin view toggle, etc.). */
export function isSameOriginMutation(req: Request): boolean {
  const self = new URL(req.url).origin
  const origin = req.headers.get('origin')
  if (origin) {
    try {
      return new URL(origin).origin === self
    } catch {
      return false
    }
  }
  const referer = req.headers.get('referer')
  if (referer) {
    try {
      return new URL(referer).origin === self
    } catch {
      return false
    }
  }
  const site = req.headers.get('sec-fetch-site')
  if (site === 'cross-site') return false
  return true
}