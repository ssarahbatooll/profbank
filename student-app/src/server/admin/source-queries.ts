import { adminRest } from './rest'

export type SourceRow = {
  source_id: string
  subject: string | null
  topic: string | null
  stem: string | null
  needs_review: string | null
}

const SUBJECTS = [
  'Medicine I',
  'Medicine II',
  'Obstetrics',
  'Gynaecology',
  'Paediatrics',
  'Surgery I',
  'Surgery II',
]

export async function searchSourceRecords(opts: {
  q?: string
  subject?: string
  needsReview?: 'yes' | 'no' | 'any'
  unpublishedOnly?: boolean
  limit?: number
}): Promise<SourceRow[]> {
  const limit = Math.min(50, opts.limit ?? 25)
  const parts = ['select=source_id,subject,topic,stem,needs_review', `order=source_id`, `limit=${limit}`]

  const q = opts.q?.trim()
  if (q && /^[A-Za-z0-9_-]{4,}$/.test(q)) {
    return adminRest<SourceRow[]>(
      `pb_source_records?source_id=eq.${encodeURIComponent(q)}&${parts.join('&')}`,
    )
  }

  if (opts.subject && SUBJECTS.includes(opts.subject)) {
    parts.unshift(`subject=eq.${encodeURIComponent(opts.subject)}`)
  }
  if (opts.needsReview === 'yes') parts.unshift('needs_review=eq.yes')
  if (opts.needsReview === 'no') parts.unshift('needs_review=neq.yes')

  if (q) {
    const safe = q.replace(/[%_*]/g, '').slice(0, 80)
    parts.unshift(`stem=ilike.%25${encodeURIComponent(safe)}%25`)
  }

  let rows = await adminRest<SourceRow[]>(`pb_source_records?${parts.join('&')}`)

  if (opts.unpublishedOnly && rows.length) {
    const ids = rows.map((r) => r.source_id)
    const items = await adminRest<{ id: string; active: boolean }[]>(
      `pb_items?id=in.(${ids.map(encodeURIComponent).join(',')})&select=id,active`,
    )
    const active = new Set(items.filter((i) => i.active).map((i) => i.id))
    rows = rows.filter((r) => !active.has(r.source_id))
  }

  return rows
}

export { SUBJECTS as SOURCE_SUBJECTS }