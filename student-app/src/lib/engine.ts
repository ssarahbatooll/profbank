import { mainTopicFor, topicMatches } from './topic-groups'

export type DemoQuestion = {
  id: string
  subject: string
  topic: string
  stem: string
  choices: string[]
  answer: number
  why: string
  ref: string
  demo: true
}

export type Answer = { id: string; pick: number; ok: boolean; at?: number }
export type Test = {
  ids: string[]
  answers: Answer[]
  started: number
  until: number
  done: boolean
  /** Relational session in pb_test_sessions (optional, server-filled). */
  sessionId?: string
  completedAt?: number
  /** Relational recovery can know the size of an ended round without its unanswered IDs. */
  questionCount?: number
}
export const testSize = (test: Test) => test.questionCount ?? test.ids.length
export type StudyItem = { text: string; detail: string; done: boolean; completedAt?: number }
export type HighlightSpan = { field: string; start: number; end: number }
export type Progress = {
  tests: Test[]
  notes: Record<string, string>
  flags: string[]
  cards: StudyItem[]
  tasks: StudyItem[]
  achievements?: Record<string, number>
  modules?: Record<string, import('./module-practice').ModuleState>
  highlights?: Record<string, HighlightSpan[]>
}

export const sample: DemoQuestion[] = [
  [
    'Study design',
    'Which design starts with cases and controls and looks back at exposure?',
    ['Cohort', 'Case-control', 'Randomised trial'],
    1,
    'Participants are selected by outcome. Their exposure histories are then compared.',
  ],
  [
    'Statistics',
    'Which measure is the middle value of an ordered list of five observations?',
    ['Median', 'Range', 'Mean'],
    0,
    'The median is the third observation when five observations are sorted.',
  ],
  [
    'Screening',
    'Of 100 people with a condition, 85 test positive. What is the sensitivity?',
    ['15%', '50%', '85%'],
    2,
    'Sensitivity is true positives divided by everyone with the condition.',
  ],
  [
    'Screening',
    'Of 200 people without a condition, 180 test negative. What is the specificity?',
    ['90%', '10%', '80%'],
    0,
    'Divide true negatives by all people without the condition.',
  ],
  [
    'Statistics',
    'A sample has values 2, 3 and 10. What is the arithmetic mean?',
    ['3', '5', '8'],
    1,
    'Add the three values and divide 15 by three.',
  ],
].map(([topic, stem, choices, answer, why], i) => ({
  id: 'demo-' + i,
  subject: 'Research methods',
  topic: topic as string,
  stem: stem as string,
  choices: choices as string[],
  answer: answer as number,
  why: why as string,
  ref: 'LockinDoc demo',
  demo: true as const,
}))

export class AppError extends Error {
  safe = true
  constructor(message = 'Invalid request') {
    super(message)
    this.name = 'AppError'
  }
}

export function check(ok: unknown, msg = 'Invalid request'): asserts ok {
  if (!ok) throw new AppError(msg)
}

export function fresh(): Progress {
  return { tests: [], notes: {}, flags: [], cards: [], tasks: [], highlights: {} }
}

type BankItem = { id: string; subject: string; topic: string; stem: string; choices: string[]; answer: number }

function stemKey(stem: string) {
  return stem.trim().toLowerCase().replace(/\s+/g, ' ')
}

function uniqueStemPool(pool: BankItem[]) {
  const seen = new Set<string>()
  return pool.filter((item) => {
    const key = stemKey(item.stem)
    if (!key || seen.has(key)) return false
    seen.add(key)
    return true
  })
}

function shuffleItems<T>(items: T[]) {
  const pool = [...items]
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  return pool
}

function countMap(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const out: Record<string, number> = {}
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    const n = Math.max(0, Math.floor(Number(raw) || 0))
    if (key && n > 0) out[key] = n
  }
  return Object.keys(out).length ? out : null
}

export function pickStartIds(
  pool: BankItem[],
  body: Record<string, unknown>,
  cap: number,
) {
  const bookCounts = countMap(body.bookCounts)
  const topicCounts = countMap(body.topicCounts)
  let chosen: BankItem[] = []
  if (bookCounts) {
    for (const [subject, n] of Object.entries(bookCounts)) {
      chosen.push(...shuffleItems(pool.filter((item) => item.subject === subject)).slice(0, n))
    }
  } else if (topicCounts) {
    for (const [topic, n] of Object.entries(topicCounts)) {
      chosen.push(
        ...shuffleItems(pool.filter((item) => mainTopicFor(item.subject, item.topic) === topic)).slice(0, n),
      )
    }
  } else {
    const requested = body.count === 'all' ? pool.length : Number(body.count) || 5
    chosen = shuffleItems(pool).slice(0, Math.max(1, requested))
  }
  return shuffleItems(chosen)
    .slice(0, Math.max(1, Math.min(cap, chosen.length)))
    .map((item) => item.id)
}

export function change(
  p: Progress,
  b: Record<string, unknown>,
  bank: BankItem[],
): Progress {
  const t = p.tests[0]
  const q = bank.find((x) => x.id === b.id)
  const op = b.op as string

  if (op === 'start') {
    check(!t || t.done, 'Resume the current test first')
    const subjects = Array.isArray(b.subjects)
      ? (b.subjects as unknown[]).map(String).filter(Boolean)
      : b.subject
        ? [String(b.subject)]
        : []
    let pool = bank.filter(
      (x) =>
        (!subjects.length || subjects.includes(x.subject)) &&
        topicMatches(x.subject, x.topic, String(b.topic ?? '')),
    )
    const past = new Map<string, boolean>()
    const skipped = new Set<string>()
    for (const test of [...p.tests].sort((a, b) => a.started - b.started)) {
      for (const answer of test.answers) {
        past.set(answer.id, answer.ok)
        if (answer.pick < 0) skipped.add(answer.id)
        else skipped.delete(answer.id)
      }
    }
    for (const state of Object.values(p.modules ?? {})) {
      for (const [id, status] of Object.entries(state.latest)) {
        past.set(id, status.ok)
        if (status.skipped) skipped.add(id)
        else skipped.delete(id)
      }
    }
    if (b.pool === 'Unused' || b.pool === 'Unattempted') pool = pool.filter((x) => !past.has(x.id))
    if (b.pool === 'Marked') pool = pool.filter((x) => p.flags.includes(x.id))
    if (b.pool === 'Incorrect')
      pool = pool.filter((x) => past.get(x.id) === false && !skipped.has(x.id))
    if (b.pool === 'Skipped') pool = pool.filter((x) => skipped.has(x.id))
    if (b.pool === 'Attempted') pool = pool.filter((x) => past.has(x.id))
    if (subjects.length !== 1) pool = uniqueStemPool(pool)
    check(pool.length, 'No questions match these filters')
    const cap = Math.max(1, Number(b.maxCount) || 200)
    const ids = pickStartIds(pool, b, cap)
    check(ids.length, 'No questions match these filters')
    p.tests.unshift({
      ids,
      answers: [],
      started: Date.now(),
      until: b.timed ? Date.now() + ids.length * 90000 : 0,
      done: false,
    })
  } else if (op === 'answer') {
    check(t && !t.done && q && t.ids[t.answers.length] === q.id, 'Question changed. Refresh.')
    check(!t.until || Date.now() < t.until, 'Time expired. End the test.')
    const pick = b.pick as number
    check(Number.isInteger(pick) && pick >= -1 && pick < q.choices.length)
    t.answers.push({ id: q.id, pick, ok: pick === q.answer, at: Date.now() })
    t.done = t.answers.length === t.ids.length
    if (t.done) t.completedAt = Date.now()
  } else if (op === 'finish') {
    check(t && !t.done)
    t.done = true
    t.completedAt = Date.now()
  } else if (op === 'flag') {
    check(q)
    p.flags = p.flags.includes(q.id)
      ? p.flags.filter((i) => i !== q.id)
      : [...p.flags, q.id]
  } else if (op === 'note') {
    check(q && typeof b.text === 'string')
    p.notes[q.id] = (b.text as string).slice(0, 2000)
  } else if (op === 'highlight') {
    check(typeof b.id === 'string' && b.id)
    const spans = Array.isArray(b.spans) ? b.spans : []
    const clean = spans
      .filter((span): span is { field: string; start: number; end: number } => {
        if (!span || typeof span !== 'object') return false
        const row = span as { field?: unknown; start?: unknown; end?: unknown }
        return typeof row.field === 'string' && Number.isInteger(row.start) && Number.isInteger(row.end)
      })
      .map((span) => ({
        field: span.field.slice(0, 24),
        start: Math.max(0, span.start),
        end: Math.max(0, span.end),
      }))
      .filter((span) => span.end > span.start)
      .slice(0, 40)
    if (!p.highlights) p.highlights = {}
    if (clean.length) p.highlights[b.id] = clean
    else delete p.highlights[b.id]
  } else if (op === 'cards' || op === 'tasks') {
    const key = op as 'cards' | 'tasks'
    const a = p[key]
    if (Number.isInteger(b.index)) {
      const index = b.index as number
      check(a[index])
      if (b.remove) a.splice(index, 1)
      else if (typeof b.detail === 'string' && b.detail.trim()) {
        a[index].detail = b.detail.trim().slice(0, 1000)
      } else {
        a[index].done = !a[index].done
        a[index].completedAt = a[index].done ? Date.now() : undefined
      }
    } else {
      check(
        typeof b.text === 'string' &&
          (b.text as string).trim() &&
          typeof b.detail === 'string' &&
          (b.detail as string).trim(),
      )
      a.unshift({
        text: (b.text as string).slice(0, 500),
        detail: (b.detail as string).slice(0, 1000),
        done: false,
      })
    }
  } else check(false)
  return p
}

export function display(
  p: Progress,
  bank: (BankItem & { why?: string; ref?: string })[],
): (Omit<BankItem, 'answer'> & { answer?: number; why?: string; ref?: string })[] {
  const visible = new Set(
    p.tests.flatMap((t) =>
      t.done || !t.until ? t.answers.map((a) => a.id) : [],
    ),
  )
  for (const state of Object.values(p.modules ?? {})) {
    for (const id of Object.keys(state.latest)) visible.add(id)
  }
  return bank.map(({ answer, why, ref, ...q }) =>
    visible.has(q.id) ? { ...q, answer, why, ref } : q,
  )
}