import { adminRest } from './rest'

export const PUBLISHED_MODULES = ['Medicine I', 'Medicine II', 'Surgery I', 'Surgery II', 'Obstetrics', 'Gynaecology', 'Paediatrics']

export type PublishedQuestionRow = {
  id: string
  subject: string
  topic: string
  stem: string
  active: boolean
}

const PAGE = 40

function safeTerm(value: string) {
  return value.replace(/[%_*,()]/g, '').slice(0, 80)
}

export async function searchPublishedQuestions(opts: {
  q?: string
  subject?: string
  page?: number
}): Promise<{ rows: PublishedQuestionRow[]; page: number; pages: number; total: number }> {
  const page = Math.max(1, opts.page ?? 1)
  const parts = ['select=id,subject,topic,stem,active', 'order=id', `limit=${PAGE}`, `offset=${(page - 1) * PAGE}`]
  if (opts.subject && PUBLISHED_MODULES.includes(opts.subject)) {
    parts.unshift(`subject=eq.${encodeURIComponent(opts.subject)}`)
  }
  const q = opts.q?.trim() ?? ''
  if (q) {
    const term = encodeURIComponent(`*${safeTerm(q)}*`)
    parts.unshift(`or=(id.ilike.${term},stem.ilike.${term},topic.ilike.${term})`)
  }
  const rows = await adminRest<PublishedQuestionRow[]>(`pb_items?${parts.join('&')}`)
  const countParts = parts.filter((part) => !part.startsWith('select=') && !part.startsWith('order=') && !part.startsWith('limit=') && !part.startsWith('offset='))
  let total = 0
  for (let offset = 0; offset < 20000; offset += 1000) {
    const batch = await adminRest<{ id: string }[]>(`pb_items?select=id&${countParts.join('&')}&limit=1000&offset=${offset}`)
    total += batch.length
    if (batch.length < 1000) break
  }
  return { rows, page, pages: Math.max(1, Math.ceil(total / PAGE)), total }
}
