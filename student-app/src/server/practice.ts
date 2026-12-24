import { check, type Progress } from '@/lib/engine'
import {
  emptyModule,
  moduleMap,
  PRACTICE_MODULES,
  type ModuleState,
  type PublicQuestion,
} from '@/lib/module-practice'
import { revealQuestion, stripQuestion, type ReviewPayload } from '@/lib/review-payload'
import type { BankRow } from './study-bank'
import { loadItemsByIds } from './study-bank'

type DbCall = (path: string, data?: unknown | null, method?: string) => Promise<unknown>

export async function loadCatalogRows(
  db: DbCall,
  paid: boolean,
  demoPool: BankRow[],
): Promise<{ id: string; subject: string; topic: string }[]> {
  if (!paid) return demoPool.map(({ id, subject, topic }) => ({ id, subject, topic }))
  const catalog: { id: string; subject: string; topic: string }[] = []
  for (let offset = 0; offset < 20000; offset += 1000) {
    const rows = (await db(
      `items?active=eq.true&order=id&select=id,subject,topic&limit=1000&offset=${offset}`,
    )) as { id: string; subject: string; topic: string }[]
    catalog.push(...rows)
    if (rows.length < 1000) break
  }
  return catalog
}

export async function loadModuleIds(
  db: DbCall,
  subject: string,
  paid: boolean,
  demoPool: BankRow[],
  demoLimit: number,
): Promise<string[]> {
  if (!paid) {
    return demoPool.filter((q) => q.subject === subject).slice(0, demoLimit).map((q) => q.id)
  }
  const ids: string[] = []
  for (let offset = 0; offset < 20000; offset += 1000) {
    const rows = (await db(
      `items?active=eq.true&subject=eq.${encodeURIComponent(subject)}&order=id&select=id&limit=1000&offset=${offset}`,
    )) as { id: string }[]
    ids.push(...rows.map((q) => q.id))
    if (rows.length < 1000) break
  }
  return ids
}

export function publicFromRow(row: BankRow, reveal: boolean): PublicQuestion {
  return reveal ? { ...stripQuestion(row), answer: row.answer, why: row.why, ref: row.ref } : stripQuestion(row)
}

export async function loadPublicQuestions(
  db: DbCall,
  ids: string[],
  paid: boolean,
  demoPool: BankRow[],
  revealIds: Set<string>,
): Promise<PublicQuestion[]> {
  const allowed = paid ? null : new Set(demoPool.map((q) => q.id))
  const wanted = ids.filter((id) => !allowed || allowed.has(id))
  const rows = paid ? await loadItemsByIds(db, wanted) : demoPool.filter((q) => wanted.includes(q.id))
  const byId = new Map(rows.map((q) => [q.id, q]))
  return wanted
    .map((id) => byId.get(id))
    .filter((q): q is BankRow => Boolean(q))
    .map((q) => publicFromRow(q, revealIds.has(q.id)))
}

export function reviewForAnswer(
  row: Pick<BankRow, 'id' | 'subject' | 'topic' | 'stem' | 'choices' | 'answer' | 'why' | 'ref'> | undefined,
  timedLocked: boolean,
): ReviewPayload | null {
  if (!row || timedLocked) return null
  return revealQuestion(row)
}

export async function persistModuleProgress(
  studentId: string,
  subject: string,
  state: ModuleState,
) {
  try {
    const { getEnv } = await import('./env')
    const env = getEnv()
    await fetch(`${env.SUPABASE_URL}/rest/v1/pb_module_progress`, {
      method: 'POST',
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY!,
        Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY!,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify({
        student_id: studentId,
        subject,
        question_ids: state.ids,
        position: state.index,
        latest: state.latest,
        attempts: state.attempts.slice(-500),
        updated_at: new Date().toISOString(),
      }),
    })
  } catch {
    /* table may not exist until migration 015 */
  }
}

export async function openModule(input: {
  db: DbCall
  progress: Progress
  subject: string
  paid: boolean
  demoPool: BankRow[]
  demoLimit: number
  restart?: boolean
  index?: number
}): Promise<ModuleState> {
  check(PRACTICE_MODULES.includes(input.subject as (typeof PRACTICE_MODULES)[number]), 'Choose a module.')
  const modules = moduleMap(input.progress)
  const ids = await loadModuleIds(input.db, input.subject, input.paid, input.demoPool, input.demoLimit)
  check(ids.length, 'No published questions are available in this module yet.')
  const current = modules[input.subject] ?? emptyModule()
  const sameBank =
    current.ids.length === ids.length && current.ids.every((id, i) => id === ids[i])
  const next: ModuleState = {
    ids,
    index: 0,
    latest: current.latest ?? {},
    attempts: current.attempts ?? [],
  }
  if (!input.restart && sameBank) next.index = current.index
  if (typeof input.index === 'number') next.index = input.index
  next.index = Math.max(0, Math.min(ids.length - 1, next.index))
  modules[input.subject] = next
  return next
}

export function recordModuleAttempt(
  state: ModuleState,
  id: string,
  pick: number,
  ok: boolean,
) {
  const at = Date.now()
  const skipped = pick < 0
  const status = { pick, ok, skipped, at }
  state.latest[id] = status
  state.attempts.push({ id, ...status })
}