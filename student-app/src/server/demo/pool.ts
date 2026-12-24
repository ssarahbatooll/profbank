import { sample } from '@/lib/engine'
import { PRACTICE_MODULES } from '@/lib/module-practice'
import { getSetting } from '../admin/queries'
import { adminRest } from '../admin/rest'
import { getEnv } from '../env'
import { readStudyCache, writeStudyCache } from '../study-cache'
import type { DemoConfig } from '@/lib/demo-entitlements'

export type PoolItem = {
  id: string
  subject: string
  topic: string
  stem: string
  choices: string[]
  answer: number
  why: string
  ref: string
  demo: boolean
}

export async function getDemoConfig(): Promise<DemoConfig> {
  const cached = readStudyCache<DemoConfig>('demo-config')
  if (cached) return cached
  const raw = await getSetting('demo')
  const value = (raw ?? {}) as DemoConfig
  writeStudyCache('demo-config', value)
  return value
}

export function capDemoPoolPerSubject(items: PoolItem[], perModule: number): PoolItem[] {
  const bySubject = new Map<string, PoolItem[]>()
  for (const q of items) {
    const list = bySubject.get(q.subject) ?? []
    if (list.length < perModule) list.push(q)
    bySubject.set(q.subject, list)
  }
  return [...bySubject.values()].flat()
}

export async function loadDemoPoolItems(perModule = 15): Promise<PoolItem[]> {
  const cached = readStudyCache<PoolItem[]>(`demo-pool:${perModule}`)
  if (cached) return cached
  try {
    const rows = await adminRest<
      { question_id: string; guest_visible: boolean; active: boolean }[]
    >('pb_demo_pool?active=eq.true&select=question_id,guest_visible,active&order=subject,slot')
    if (!rows.length) return capDemoPoolPerSubject(fallbackPool(), perModule)
    const ids = rows.map((r) => r.question_id)
    const items = await adminRest<PoolItem[]>(
      `pb_items?id=in.(${ids.join(',')})&select=*`,
    )
    const order = new Map(ids.map((id, i) => [id, i]))
    const sorted = items.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))
    const capped = capDemoPoolPerSubject(sorted, perModule)
    writeStudyCache(`demo-pool:${perModule}`, capped)
    return capped
  } catch {
    return capDemoPoolPerSubject(fallbackPool(), perModule)
  }
}

function fallbackPool(): PoolItem[] {
  return sample.map((q) => ({ ...q, demo: true }))
}

async function countActiveSubject(subject: string) {
  const env = getEnv()
  const key = env.SUPABASE_SERVICE_ROLE_KEY!
  const response = await fetch(
    `${env.SUPABASE_URL}/rest/v1/pb_items?active=eq.true&subject=eq.${encodeURIComponent(subject)}&select=id`,
    {
      method: 'HEAD',
      headers: {
        apikey: key,
        Authorization: 'Bearer ' + key,
        Prefer: 'count=exact',
        Range: '0-0',
      },
    },
  )
  if (!response.ok) throw new Error('Could not count published questions.')
  const range = response.headers.get('content-range') ?? ''
  const total = Number(range.split('/')[1])
  return Number.isFinite(total) ? total : 0
}

export async function publishedCountsBySubject(): Promise<Map<string, number>> {
  const cached = readStudyCache<[string, number][]>('published-counts')
  if (cached) return new Map(cached)
  const map = new Map<string, number>()
  try {
    const counts = await Promise.all(
      PRACTICE_MODULES.map(async (subject) => [subject, await countActiveSubject(subject)] as const),
    )
    for (const [subject, count] of counts) map.set(subject, count)
    writeStudyCache('published-counts', [...map.entries()])
  } catch {
    try {
      for (let offset = 0; offset < 20000; offset += 1000) {
        const rows = await adminRest<{ subject: string }[]>(
          `pb_items?active=eq.true&select=subject&order=id&limit=1000&offset=${offset}`,
        )
        if (!rows.length) break
        for (const r of rows) map.set(r.subject, (map.get(r.subject) ?? 0) + 1)
        if (rows.length < 1000) break
      }
      writeStudyCache('published-counts', [...map.entries()])
    } catch {
      /* empty */
    }
  }
  return map
}

export async function demoCountsBySubject(pool: PoolItem[]): Promise<Map<string, number>> {
  const map = new Map<string, number>()
  for (const q of pool) map.set(q.subject, (map.get(q.subject) ?? 0) + 1)
  return map
}