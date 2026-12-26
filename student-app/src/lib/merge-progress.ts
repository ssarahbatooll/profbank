import type { Answer, Progress, StudyItem, Test } from './engine'
import type { ModuleState } from './module-practice'

function mergeModuleWrites(local: ModuleState, remote: ModuleState): ModuleState {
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

function testKey(test: Test) {
  return test.sessionId || `started:${test.started}`
}

function mergeAnswers(local: Answer[], remote: Answer[]) {
  const byId = new Map<string, Answer>()
  for (const answer of remote) byId.set(answer.id, answer)
  for (const answer of local) {
    const prev = byId.get(answer.id)
    if (!prev || (answer.at ?? 0) >= (prev.at ?? 0)) byId.set(answer.id, answer)
  }
  const order = [...local, ...remote].map((answer) => answer.id)
  const seen = new Set<string>()
  const out: Answer[] = []
  for (const id of order) {
    if (seen.has(id)) continue
    seen.add(id)
    const answer = byId.get(id)
    if (answer) out.push(answer)
  }
  return out
}

function mergeTests(local: Test[], remote: Test[]) {
  const map = new Map<string, Test>()
  for (const test of remote) map.set(testKey(test), test)
  for (const test of local) {
    const key = testKey(test)
    const prev = map.get(key)
    if (!prev) {
      map.set(key, test)
      continue
    }
    map.set(key, {
      ...prev,
      ...test,
      ids: test.ids.length ? test.ids : prev.ids,
      answers: mergeAnswers(test.answers ?? [], prev.answers ?? []),
      done: Boolean(test.done || prev.done),
      until: test.until || prev.until,
    })
  }
  const out: Test[] = []
  const seen = new Set<string>()
  for (const test of local) {
    const key = testKey(test)
    const merged = map.get(key)
    if (!merged || seen.has(key)) continue
    seen.add(key)
    out.push(merged)
  }
  for (const test of remote) {
    const key = testKey(test)
    if (seen.has(key)) continue
    seen.add(key)
    const merged = map.get(key)
    if (merged) out.push(merged)
  }
  return out
}

function mergeItems(local: StudyItem[], remote: StudyItem[]) {
  const out = [...local]
  const seen = new Set(local.map((item) => item.text))
  for (const item of remote) {
    if (seen.has(item.text)) continue
    seen.add(item.text)
    out.push(item)
  }
  return out
}

/** Keep answers, notes, flags, and module position from every signed-in screen. */
export function mergeProgress(local: Progress, remote: Progress): Progress {
  const notes = { ...(remote.notes ?? {}) }
  for (const [id, text] of Object.entries(local.notes ?? {})) {
    if (!notes[id] || text.length >= notes[id].length) notes[id] = text
  }
  const flags = [...(local.flags ?? [])]
  for (const id of remote.flags ?? []) {
    if (!flags.includes(id)) flags.push(id)
  }
  const achievements = { ...(remote.achievements ?? {}) }
  for (const [name, at] of Object.entries(local.achievements ?? {})) {
    achievements[name] = Math.max(achievements[name] ?? 0, at)
  }
  const modules: Record<string, ModuleState> = { ...(remote.modules ?? {}) }
  for (const [key, state] of Object.entries(local.modules ?? {})) {
    modules[key] = modules[key] ? mergeModuleWrites(state, modules[key]) : state
  }
  const highlights = { ...(remote.highlights ?? {}) }
  for (const [id, spans] of Object.entries(local.highlights ?? {})) {
    if (!highlights[id] || spans.length >= highlights[id].length) highlights[id] = spans
  }
  return {
    tests: mergeTests(local.tests ?? [], remote.tests ?? []),
    notes,
    flags,
    cards: mergeItems(local.cards ?? [], remote.cards ?? []),
    tasks: mergeItems(local.tasks ?? [], remote.tasks ?? []),
    achievements,
    modules,
    highlights,
  }
}
