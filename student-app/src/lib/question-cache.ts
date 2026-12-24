import type { PublicQuestion } from './module-practice'

const MAX_QUESTIONS = 48

export type CachedQuestion = PublicQuestion

export function rememberQuestions(
  cache: Map<string, CachedQuestion>,
  incoming: Array<CachedQuestion | null | undefined>,
) {
  for (const item of incoming) {
    if (!item?.id) continue
    const prev = cache.get(item.id)
    cache.set(item.id, prev ? { ...prev, ...item } : item)
  }
  while (cache.size > MAX_QUESTIONS) {
    const oldest = cache.keys().next().value
    if (!oldest) break
    cache.delete(oldest)
  }
  return cache
}

export function nearbyIds(ids: string[], index: number, ahead = 4, behind = 1) {
  if (!ids.length) return []
  const start = Math.max(0, index - behind)
  const end = Math.min(ids.length, index + ahead + 1)
  return ids.slice(start, end)
}
