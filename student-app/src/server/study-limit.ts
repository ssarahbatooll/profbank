const MAX_INFLIGHT = 16
const MAX_PER_USER = 8
const MAX_CATALOG = 2

let inflight = 0
let catalogInflight = 0
const perUser = new Map<string, number>()

export function tryAcquireStudySlot(userId: string, op: string) {
  if (inflight >= MAX_INFLIGHT) return false
  if (op === 'catalog' && catalogInflight >= MAX_CATALOG) return false
  const current = perUser.get(userId) ?? 0
  if (current >= MAX_PER_USER) return false
  inflight += 1
  perUser.set(userId, current + 1)
  if (op === 'catalog') catalogInflight += 1
  return true
}

export function releaseStudySlot(userId: string, op: string) {
  inflight = Math.max(0, inflight - 1)
  const next = (perUser.get(userId) ?? 1) - 1
  if (next <= 0) perUser.delete(userId)
  else perUser.set(userId, next)
  if (op === 'catalog') catalogInflight = Math.max(0, catalogInflight - 1)
}

export function studySlotSnapshot() {
  return { inflight, catalogInflight, users: perUser.size, maxInflight: MAX_INFLIGHT }
}
