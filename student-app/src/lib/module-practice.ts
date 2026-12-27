import type { Progress } from './engine'

export const PRACTICE_MODULES = [
  'Medicine I',
  'Medicine II',
  'Surgery I',
  'Surgery II',
  'Obstetrics',
  'Gynaecology',
  'Paediatrics',
] as const

export type QuestionStatus = {
  pick: number
  ok: boolean
  skipped: boolean
  at: number
}

export type ModuleAttempt = QuestionStatus & { id: string; mutationId?: string }

export type ModuleState = {
  ids: string[]
  index: number
  latest: Record<string, QuestionStatus>
  attempts: ModuleAttempt[]
}

export type PublicQuestion = {
  id: string
  subject: string
  topic: string
  stem: string
  choices: string[]
  answer?: number
  why?: string
  ref?: string
}

export function emptyModule(): ModuleState {
  return { ids: [], index: 0, latest: {}, attempts: [] }
}

export function moduleScore(state: Pick<ModuleState, 'ids' | 'latest'>) {
  let attempted = 0
  let skipped = 0
  let correct = 0
  for (const id of state.ids) {
    const latest = state.latest[id]
    if (!latest) continue
    attempted++
    if (latest.skipped) skipped++
    else if (latest.ok) correct++
  }
  const total = state.ids.length
  const answered = Math.max(0, attempted - skipped)
  const incorrect = Math.max(0, answered - correct)
  return {
    total,
    attempted,
    skipped,
    correct,
    incorrect,
    answered,
    unanswered: Math.max(0, total - attempted),
    accuracy: answered ? Math.round((100 * correct) / answered) : null,
    score: total ? Math.round((100 * correct) / total) : 0,
  }
}

export function moduleMap(p: Progress): Record<string, ModuleState> {
  if (!p.modules) p.modules = {}
  return p.modules
}

export function latestByQuestion(p: Progress): Map<string, QuestionStatus> {
  const latest = new Map<string, QuestionStatus>()
  for (const test of [...p.tests].sort((a, b) => a.started - b.started)) {
    for (const answer of test.answers) {
      latest.set(answer.id, {
        pick: answer.pick,
        ok: answer.ok,
        skipped: answer.pick < 0,
        at: answer.at ?? test.started,
      })
    }
  }
  for (const state of Object.values(p.modules ?? {})) {
    for (const [id, status] of Object.entries(state.latest)) latest.set(id, status)
  }
  return latest
}

export function moduleStats(
  subject: string,
  catalog: { id: string; subject: string }[],
  p: Progress,
  publishedCount?: number,
) {
  const ids = catalog.length
    ? catalog.filter((q) => q.subject === subject).map((q) => q.id)
    : Object.keys(p.modules?.[subject]?.latest ?? {})
  const latest = latestByQuestion(p)
  let attempted = 0
  let correct = 0
  let answered = 0
  for (const id of ids) {
    const status = latest.get(id)
    if (!status) continue
    attempted++
    if (!status.skipped) {
      answered++
      if (status.ok) correct++
    }
  }
  const total = publishedCount ?? (catalog.length ? ids.length : Math.max(ids.length, attempted))
  return {
    published: total,
    attempted,
    remaining: Math.max(0, total - attempted),
    accuracy: answered ? Math.round((100 * correct) / answered) : null,
    completion: total ? Math.round((100 * attempted) / total) : 0,
    resumeIndex: p.modules?.[subject]?.index ?? 0,
    started: Object.entries(p.modules ?? {}).some(
      ([key, state]) =>
        (key === subject || key.startsWith(`${subject}::`)) &&
        Boolean(state.ids.length || Object.keys(state.latest ?? {}).length),
    ),
  }
}

export function filterPool(
  ids: string[],
  pool: string,
  p: Progress,
): string[] {
  const latest = latestByQuestion(p)
  if (pool === 'Unused' || pool === 'Unattempted') return ids.filter((id) => !latest.has(id))
  if (pool === 'Incorrect') return ids.filter((id) => latest.get(id)?.ok === false && !latest.get(id)?.skipped)
  if (pool === 'Skipped') return ids.filter((id) => latest.get(id)?.skipped)
  if (pool === 'Marked') return ids.filter((id) => p.flags.includes(id))
  if (pool === 'Attempted') return ids.filter((id) => latest.has(id))
  return ids
}