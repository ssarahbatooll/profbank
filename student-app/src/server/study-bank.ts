import type { Progress } from '@/lib/engine'
import { topicMatches } from '@/lib/topic-groups'

export type BankRow = {
  id: string
  subject: string
  topic: string
  stem: string
  choices: string[]
  answer: number
  why?: string
  ref?: string
  active?: boolean
}

type DbCall = (path: string, data?: unknown | null, method?: string) => Promise<unknown>

const ITEM_FIELDS =
  'id,subject,topic,stem,choices,answer,why,ref,active'

export async function loadFullPaidBank(db: DbCall): Promise<BankRow[]> {
  const bank: BankRow[] = []
  for (let i = 0; i < 20000; i += 500) {
    const rows = (await db(
      `items?active=eq.true&order=id&limit=500&offset=${i}&select=${ITEM_FIELDS}`,
    )) as BankRow[]
    bank.push(...rows)
    if (rows.length < 500) break
  }
  return bank
}

export async function loadNeededStudyItems(
  db: DbCall,
  progress: Progress,
  paid: boolean,
  demoPool: BankRow[],
): Promise<BankRow[]> {
  const ids = [
    ...(progress.tests[0] && !progress.tests[0].done ? progress.tests[0].ids : []),
    ...progress.flags,
    ...Object.keys(progress.notes),
    ...Object.values(progress.modules ?? {}).flatMap((m) => {
      const current = m.ids[m.index]
      const nearby = m.ids.slice(Math.max(0, m.index - 1), m.index + 3)
      return current ? nearby : []
    }),
  ]
  if (!paid) return demoPool
  return loadItemsByIds(db, ids, { activeOnly: false })
}

export async function loadItemsByIds(
  db: DbCall,
  ids: string[],
  options?: { activeOnly?: boolean },
): Promise<BankRow[]> {
  const unique = [...new Set(ids.filter(Boolean))]
  if (!unique.length) return []
  const activeOnly = options?.activeOnly !== false
  const chunks: BankRow[] = []
  for (let i = 0; i < unique.length; i += 80) {
    const slice = unique.slice(i, i + 80)
    const inList = slice.map(encodeURIComponent).join(',')
    const active = activeOnly ? '&active=eq.true' : ''
    const rows = (await db(
      `items?id=in.(${inList})${active}&select=${ITEM_FIELDS}`,
    )) as BankRow[]
    chunks.push(...rows)
  }
  return chunks
}

export async function loadPaidPool(
  db: DbCall,
  subject?: string | null,
  topic?: string | null,
): Promise<BankRow[]> {
  const bank: BankRow[] = []
  let path = `items?active=eq.true&order=id&select=${ITEM_FIELDS}&limit=500`
  if (subject) path += `&subject=eq.${encodeURIComponent(String(subject))}`
  const wanted = topic ? String(topic) : ''
  for (let offset = 0; offset < 20000; offset += 500) {
    const rows = (await db(`${path}&offset=${offset}`)) as BankRow[]
    bank.push(...rows.filter((row) => topicMatches(row.subject, row.topic, wanted)))
    if (rows.length < 500) break
  }
  return bank
}

/** Minimal rows for grading / flags — no stem payload required. */
export async function loadBankForMutation(
  db: DbCall,
  op: string,
  progress: Progress,
  body: Record<string, unknown>,
  paid: boolean,
  demoPool: BankRow[],
): Promise<BankRow[]> {
  const active = progress.tests[0]
  if (!paid) return demoPool

  if (op === 'start') {
    const bookCounts =
      body.bookCounts && typeof body.bookCounts === 'object' && !Array.isArray(body.bookCounts)
        ? (body.bookCounts as Record<string, unknown>)
        : null
    const subjects = bookCounts
      ? Object.keys(bookCounts).filter((name) => Number(bookCounts[name]) > 0)
      : Array.isArray(body.subjects)
        ? (body.subjects as unknown[]).map(String).filter(Boolean)
        : body.subject
          ? [String(body.subject)]
          : []
    if (subjects.length > 1) {
      const rows: BankRow[] = []
      for (const subject of subjects) {
        rows.push(...(await loadPaidPool(db, subject, body.topic ? String(body.topic) : null)))
      }
      return rows
    }
    if (!subjects.length && !body.subject) {
      return loadPaidPool(db, null, body.topic ? String(body.topic) : null)
    }
    return loadPaidPool(
      db,
      subjects[0] ?? null,
      body.topic ? String(body.topic) : null,
    )
  }
  if (op === 'answer' || op === 'flag' || op === 'note' || op === 'highlight') {
    const id = String(body.id ?? '')
    return loadItemsByIds(db, [id], { activeOnly: false })
  }
  if (op === 'finish' && active?.ids?.length) {
    return loadItemsByIds(db, active.ids, { activeOnly: false })
  }
  return []
}