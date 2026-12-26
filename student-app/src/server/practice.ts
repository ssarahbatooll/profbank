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
import { nextEligibleIndex, resumeModuleIndex } from '@/lib/module-resume'
import { legacyTopicKeys, mainTopicFor, relatedProgressKeys, sortIdsByBookOrder, topicMatches } from '@/lib/topic-groups'
import { loadItemsByIds } from './study-bank'
import { readStudyCache, writeStudyCache } from './study-cache'

type DbCall = (path: string, data?: unknown | null, method?: string) => Promise<unknown>

export async function loadCatalogRows(
  db: DbCall,
  paid: boolean,
  demoPool: BankRow[],
): Promise<{ id: string; subject: string; topic: string }[]> {
  if (!paid) return demoPool.map(({ id, subject, topic }) => ({ id, subject, topic }))
  const cached = readStudyCache<{ id: string; subject: string; topic: string }[]>('catalog')
  if (cached) return cached
  const pages = await Promise.all(
    PRACTICE_MODULES.map(async (subject) => {
      const rows: { id: string; subject: string; topic: string }[] = []
      for (let offset = 0; offset < 20000; offset += 1000) {
        const page = (await db(
          `items?active=eq.true&subject=eq.${encodeURIComponent(subject)}&order=id&select=id,subject,topic&limit=1000&offset=${offset}`,
        )) as { id: string; subject: string; topic: string }[]
        rows.push(...page)
        if (page.length < 1000) break
      }
      return rows
    }),
  )
  const catalog = pages.flat()
  writeStudyCache('catalog', catalog)
  return catalog
}

export function moduleProgressKey(subject: string, topic?: string | null) {
  const clean = String(topic ?? '').trim()
  return clean ? `${subject}::${clean}` : subject
}

export async function loadModuleIds(
  db: DbCall,
  subject: string,
  paid: boolean,
  demoPool: BankRow[],
  demoLimit: number,
  topic?: string | null,
): Promise<string[]> {
  const topicName = String(topic ?? '').trim()
  if (!paid) {
    return demoPool
      .filter((q) => q.subject === subject && topicMatches(subject, q.topic, topicName))
      .slice(0, demoLimit)
      .map((q) => q.id)
  }
  const cacheKey = `module-ids:${subject}:${topicName || '*'}`
  const cached = readStudyCache<string[]>(cacheKey)
  if (cached) return cached
  const rows: { id: string; topic: string }[] = []
  for (let offset = 0; offset < 20000; offset += 1000) {
    const page = (await db(
      `items?active=eq.true&subject=eq.${encodeURIComponent(subject)}&order=id&select=id,topic&limit=1000&offset=${offset}`,
    )) as { id: string; topic: string }[]
    rows.push(...page.filter((q) => topicMatches(subject, q.topic, topicName)))
    if (page.length < 1000) break
  }
  const ids = topicName ? sortIdsByBookOrder(subject, topicName, rows) : rows.map((q) => q.id)
  writeStudyCache(cacheKey, ids)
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
  const rows = paid
    ? await loadItemsByIds(db, wanted, { activeOnly: false })
    : demoPool.filter((q) => wanted.includes(q.id))
  const byId = new Map(rows.map((q) => [q.id, q]))
  return wanted
    .map((id) => byId.get(id))
    .filter((q): q is BankRow => Boolean(q) && (q!.active !== false || revealIds.has(q!.id)))
    .map((q) => publicFromRow(q, revealIds.has(q.id)))
}

export function reviewForAnswer(
  row: Pick<BankRow, 'id' | 'subject' | 'topic' | 'stem' | 'choices' | 'answer' | 'why' | 'ref'> | undefined,
  timedLocked: boolean,
): ReviewPayload | null {
  if (!row || timedLocked) return null
  return revealQuestion(row)
}

export type StoredModule = ModuleState & { updatedAt?: string | null }

export function mergeModuleWrites(local: ModuleState, remote: ModuleState): ModuleState {
  const latest = { ...(remote.latest ?? {}) }
  for (const [id, status] of Object.entries(local.latest ?? {})) {
    if (!latest[id] || (status.at ?? 0) >= (latest[id].at ?? 0)) latest[id] = status
  }
  const seen = new Set(
    (remote.attempts ?? []).map((attempt) => attempt.mutationId || `${attempt.id}:${attempt.at}`),
  )
  const attempts = [...(remote.attempts ?? [])]
  for (const attempt of local.attempts ?? []) {
    const key = attempt.mutationId || `${attempt.id}:${attempt.at}`
    if (seen.has(key)) continue
    seen.add(key)
    attempts.push(attempt)
  }
  return {
    ids: local.ids.length ? local.ids : remote.ids,
    index: local.index,
    latest,
    attempts: attempts.slice(-500),
  }
}

export async function loadStoredModule(
  db: DbCall,
  studentId: string,
  subject: string,
): Promise<StoredModule | null> {
  try {
    const rows = (await db(
      `module_progress?student_id=eq.${encodeURIComponent(studentId)}&subject=eq.${encodeURIComponent(subject)}&select=question_ids,position,latest,attempts,updated_at&limit=1`,
    )) as {
      question_ids: string[]
      position: number
      latest: ModuleState['latest']
      attempts: ModuleState['attempts']
      updated_at?: string
    }[]
    const row = rows[0]
    if (!row?.question_ids?.length) return null
    return {
      ids: row.question_ids,
      index: row.position ?? 0,
      latest: row.latest ?? {},
      attempts: row.attempts ?? [],
      updatedAt: row.updated_at ?? null,
    }
  } catch {
    return null
  }
}

export async function loadGroupedStoredModule(
  db: DbCall,
  studentId: string,
  progressKey: string,
  subject: string,
  mainTopic: string,
  progressModules?: Record<string, ModuleState>,
): Promise<StoredModule | null> {
  let merged = await loadStoredModule(db, studentId, progressKey)
  const absorb = (state: ModuleState | null | undefined) => {
    if (!state) return
    if (!merged) {
      merged = { ...state, updatedAt: null }
      return
    }
    const next = mergeModuleWrites(
      { ids: merged.ids, index: merged.index, latest: merged.latest, attempts: merged.attempts },
      state,
    )
    merged = { ...next, ids: merged.ids.length ? merged.ids : next.ids, index: merged.index, updatedAt: merged.updatedAt }
  }
  absorb(progressModules?.[progressKey])
  const parentKey = `${subject}::${mainTopic}`
  if (parentKey !== progressKey) {
    absorb(progressModules?.[parentKey])
    absorb(await loadStoredModule(db, studentId, parentKey))
  } else {
    for (const key of legacyTopicKeys(subject, mainTopic)) {
      absorb(progressModules?.[key])
      absorb(await loadStoredModule(db, studentId, key))
    }
  }
  return merged
}

export function mergeRelatedLatest(
  progress: Progress,
  subject: string,
  topic: string | null | undefined,
  ids: string[],
): { latest: ModuleState['latest']; attempts: ModuleState['attempts'] } {
  const idSet = new Set(ids)
  const latest: ModuleState['latest'] = {}
  const attempts: ModuleState['attempts'] = []
  const seen = new Set<string>()
  for (const key of relatedProgressKeys(subject, topic)) {
    const state = progress.modules?.[key]
    if (!state) continue
    for (const [id, status] of Object.entries(state.latest ?? {})) {
      if (!idSet.has(id)) continue
      if (!latest[id] || (status.at ?? 0) >= (latest[id].at ?? 0)) latest[id] = status
    }
    for (const attempt of state.attempts ?? []) {
      if (!idSet.has(attempt.id)) continue
      const stamp = attempt.mutationId || `${attempt.id}:${attempt.at}`
      if (seen.has(stamp)) continue
      seen.add(stamp)
      attempts.push(attempt)
    }
  }
  return { latest, attempts: attempts.slice(-500) }
}

export function clearRelatedAttempts(
  progress: Progress,
  subject: string,
  topic: string | null | undefined,
  ids: string[],
) {
  const idSet = new Set(ids)
  const modules = moduleMap(progress)
  for (const key of relatedProgressKeys(subject, topic)) {
    const state = modules[key]
    if (!state) continue
    const latest = { ...(state.latest ?? {}) }
    for (const id of idSet) delete latest[id]
    modules[key] = {
      ...state,
      latest,
      attempts: (state.attempts ?? []).filter((attempt) => !idSet.has(attempt.id)),
      index: key === moduleProgressKey(subject, topic) ? 0 : state.index,
    }
  }
}

function moduleHeaders(minimal = false) {
  const envHeaders = {
    'Content-Type': 'application/json',
    Prefer: minimal ? 'return=minimal' : 'return=representation',
  }
  return envHeaders
}

export async function persistModuleProgress(
  studentId: string,
  subject: string,
  state: ModuleState,
  required = false,
  expectedUpdatedAt?: string | null,
  replace = false,
) {
  try {
    const { getEnv } = await import('./env')
    const env = getEnv()
    const headers = {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY!,
      Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY!,
      ...moduleHeaders(),
    }
    let next = state
    let stamp = expectedUpdatedAt ?? null
    const currentRow = (await fetch(
      `${env.SUPABASE_URL}/rest/v1/pb_module_progress?student_id=eq.${encodeURIComponent(studentId)}&subject=eq.${encodeURIComponent(subject)}&select=question_ids,position,latest,attempts,updated_at&limit=1`,
      { headers },
    ).then(async (response) => (response.ok ? ((await response.json()) as {
      question_ids: string[]
      position: number
      latest: ModuleState['latest']
      attempts: ModuleState['attempts']
      updated_at?: string
    }[]) : [])))[0]
    if (currentRow && !replace) {
      next = mergeModuleWrites(next, {
        ids: currentRow.question_ids ?? [],
        index: next.index,
        latest: currentRow.latest ?? {},
        attempts: currentRow.attempts ?? [],
      })
      if (!stamp) stamp = currentRow.updated_at ?? null
    } else if (currentRow && !stamp) {
      stamp = currentRow.updated_at ?? null
    }
    for (let attempt = 0; attempt < 3; attempt++) {
      const payload = {
        question_ids: next.ids,
        position: next.index,
        latest: next.latest,
        attempts: next.attempts.slice(-500),
        updated_at: new Date().toISOString(),
      }
      if (stamp) {
        const patched = await fetch(
          `${env.SUPABASE_URL}/rest/v1/pb_module_progress?student_id=eq.${encodeURIComponent(studentId)}&subject=eq.${encodeURIComponent(subject)}&updated_at=eq.${encodeURIComponent(stamp)}`,
          { method: 'PATCH', headers, body: JSON.stringify(payload) },
        )
        if (patched.ok) {
          const rows = (await patched.json()) as unknown[]
          if (rows.length) {
            state.ids = next.ids
            state.index = next.index
            state.latest = next.latest
            state.attempts = next.attempts
            return
          }
        } else if (required && attempt === 2) {
          check(false, 'Could not save this answer. Try again.')
        }
        const current = (await fetch(
          `${env.SUPABASE_URL}/rest/v1/pb_module_progress?student_id=eq.${encodeURIComponent(studentId)}&subject=eq.${encodeURIComponent(subject)}&select=question_ids,position,latest,attempts,updated_at&limit=1`,
          { headers },
        ).then(async (response) => (response.ok ? ((await response.json()) as {
          question_ids: string[]
          position: number
          latest: ModuleState['latest']
          attempts: ModuleState['attempts']
          updated_at?: string
        }[]) : [])))[0]
        if (current?.question_ids?.length) {
          if (!replace) {
            next = mergeModuleWrites(next, {
              ids: current.question_ids,
              index: current.position ?? 0,
              latest: current.latest ?? {},
              attempts: current.attempts ?? [],
            })
          }
          stamp = current.updated_at ?? null
          continue
        }
      }
      const response = await fetch(
        `${env.SUPABASE_URL}/rest/v1/pb_module_progress?on_conflict=student_id,subject`,
        {
          method: 'POST',
          headers: { ...headers, Prefer: 'resolution=merge-duplicates,return=minimal' },
          body: JSON.stringify({ student_id: studentId, subject, ...payload }),
        },
      )
      if (!response.ok && required) check(false, 'Could not save this answer. Try again.')
      return
    }
    if (required) check(false, 'Could not save this answer. Try again.')
  } catch (error) {
    if (required) throw error
    /* table may not exist until migration 015 */
  }
}

export async function openModule(input: {
  db: DbCall
  progress: Progress
  subject: string
  topic?: string | null
  progressKey?: string
  paid: boolean
  demoPool: BankRow[]
  demoLimit: number
  restart?: boolean
  index?: number
}): Promise<ModuleState> {
  check(PRACTICE_MODULES.includes(input.subject as (typeof PRACTICE_MODULES)[number]), 'Choose a module.')
  const modules = moduleMap(input.progress)
  const progressKey = input.progressKey || moduleProgressKey(input.subject, input.topic)
  const published = await loadModuleIds(
    input.db,
    input.subject,
    input.paid,
    input.demoPool,
    input.demoLimit,
    input.topic,
  )
  check(published.length, input.topic ? 'No published questions are available in this topic yet.' : 'No published questions are available in this module yet.')
  const current = modules[progressKey] ?? emptyModule()
  const publishedSet = new Set(published)
  const keepSession =
    !input.restart &&
    current.ids.length === published.length &&
    current.ids.every((id) => publishedSet.has(id))
  const ids = keepSession ? current.ids : published
  if (input.restart) clearRelatedAttempts(input.progress, input.subject, input.topic, ids)
  const related = mergeRelatedLatest(input.progress, input.subject, input.topic, ids)
  const next: ModuleState = {
    ids,
    index: 0,
    latest: input.restart ? {} : { ...(current.latest ?? {}), ...related.latest },
    attempts: input.restart ? [] : related.attempts.length ? related.attempts : (current.attempts ?? []),
  }
  if (input.restart) next.index = 0
  else if (typeof input.index === 'number') next.index = input.index
  else next.index = resumeModuleIndex(ids, next.latest, keepSession ? current.index : 0)
  next.index = Math.max(0, Math.min(ids.length - 1, next.index))
  next.index = nextEligibleIndex(ids, next.index, new Set(published), next.latest)
  modules[progressKey] = next
  return next
}

export function recordModuleAttempt(
  state: ModuleState,
  id: string,
  pick: number,
  ok: boolean,
  mutationId?: string,
) {
  const at = Date.now()
  const skipped = pick < 0
  const status = { pick, ok, skipped, at }
  state.latest[id] = status
  state.attempts.push({ id, ...status, ...(mutationId ? { mutationId } : {}) })
}