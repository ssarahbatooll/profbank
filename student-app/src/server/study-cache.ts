type CacheEntry<T> = { at: number; value: T }

const TTL_MS = 5 * 60 * 1000
const store = new Map<string, CacheEntry<unknown>>()

export function readStudyCache<T>(key: string): T | null {
  const hit = store.get(key) as CacheEntry<T> | undefined
  if (!hit) return null
  if (Date.now() - hit.at > TTL_MS) {
    store.delete(key)
    return null
  }
  return hit.value
}

export function writeStudyCache<T>(key: string, value: T) {
  store.set(key, { at: Date.now(), value })
}

export function clearStudyCache(prefix?: string) {
  if (!prefix) {
    store.clear()
    return
  }
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) store.delete(key)
  }
}
