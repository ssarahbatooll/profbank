import type { Progress } from '@/lib/engine'

export type BankRow = {
  id: string
  subject: string
  topic: string
  stem: string
  choices: string[]
  answer: number
  why?: string
  ref?: string
}

type DbCall = (path: string, data?: unknown | null, method?: string) => Promise<unknown>

const ITEM_FIELDS =
  'id,subject,topic,stem,choices,answer,why,ref'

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

export async function loadItemsByIds(db: DbCall, ids: string[]): Promise<BankRow[]> {
  const unique = [...new Set(ids.filter(Boolean))]
  if (!unique.length) return []
  const chunks: BankRow[] = []
  for (let i = 0; i < unique.length; i += 80) {
    const slice = unique.slice(i, i + 80)
    const inList = slice.map(encodeURIComponent).join(',')
    const rows = (await db(
      `items?id=in.(${inList})&select=${ITEM_FIELDS}`,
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
  if (topic) path += `&topic=eq.${encodeURIComponent(String(topic))}`
  for (let offset = 0; offset < 20000; offset += 500) {
    const rows = (await db(`${path}&offset=${offset}`)) as BankRow[]
    bank.push(...rows)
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
    return loadPaidPool(
      db,
      body.subject ? String(body.subject) : null,
      body.topic ? String(body.topic) : null,
    )
  }
  if (op === 'answer' || op === 'flag' || op === 'note') {
    const id = String(body.id ?? '')
    return loadItemsByIds(db, [id])
  }
  if (op === 'finish' && active?.ids?.length) {
    return loadItemsByIds(db, active.ids)
  }
  return []
}