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
export type Progress = {
  tests: Test[]
  notes: Record<string, string>
  flags: string[]
  cards: StudyItem[]
  tasks: StudyItem[]
  achievements?: Record<string, number>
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
  ref: 'Profbank demo',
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
  return { tests: [], notes: {}, flags: [], cards: [], tasks: [] }
}

type BankItem = { id: string; subject: string; topic: string; choices: string[]; answer: number }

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
    let pool = bank.filter(
      (x) =>
        (!b.subject || x.subject === b.subject) &&
        (!b.topic || x.topic === b.topic),
    )
    const past = new Map<string, boolean>()
    for (const test of [...p.tests].sort((a, b) => a.started - b.started)) {
      for (const answer of test.answers) past.set(answer.id, answer.ok)
    }
    if (b.pool === 'Unused') pool = pool.filter((x) => !past.has(x.id))
    if (b.pool === 'Marked') pool = pool.filter((x) => p.flags.includes(x.id))
    if (b.pool === 'Incorrect')
      pool = pool.filter((x) => past.get(x.id) === false)
    check(pool.length, 'No questions match these filters')
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[pool[i], pool[j]] = [pool[j], pool[i]]
    }
    const ids = pool
      .slice(0, Math.max(1, Math.min(40, Number(b.count) || 5)))
      .map((x) => x.id)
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
  } else if (op === 'cards' || op === 'tasks') {
    const key = op as 'cards' | 'tasks'
    const a = p[key]
    if (Number.isInteger(b.index)) {
      const index = b.index as number
      check(a[index])
      if (b.remove) a.splice(index, 1)
      else {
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
  return bank.map(({ answer, why, ref, ...q }) =>
    visible.has(q.id) ? { ...q, answer, why, ref } : q,
  )
}