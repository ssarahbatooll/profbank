import { testSize, type Progress, type Test } from './engine'

export const STUDY_TIME_ZONE = 'Asia/Karachi'
export const DAILY_QUESTIONS = 5
export const DAILY_FLASHCARDS = 5
export const SUBSTANTIVE_TEST = 10
export const BANK_SUBJECTS = ['Medicine I', 'Medicine II', 'Surgery I', 'Surgery II', 'Paediatrics', 'Gynaecology', 'Obstetrics']
const DAY = 86_400_000
export type CatalogItem = { id: string; subject: string; topic: string }
const dateFormat = new Intl.DateTimeFormat('en-CA', { timeZone: STUDY_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' })

export const studyDate = (time = Date.now()) => dateFormat.format(time)
export const shiftDate = (date: string, days: number) => new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10)
export function examDays(exam?: string, now = Date.now()) {
  const days = (Date.parse(exam ?? '') - Date.parse(studyDate(now))) / DAY
  return Number.isInteger(days) && days >= 0 ? days : null
}
export function pakistanHour(now = Date.now()) {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: STUDY_TIME_ZONE, hour: 'numeric', hourCycle: 'h23' }).format(now))
  return hour === 24 ? 0 : hour
}

export function greeting(now = Date.now()) {
  const hour = pakistanHour(now)
  if (hour < 5 || hour >= 21) return 'Good night'
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export function drCatGreeting(name?: string, now = Date.now()) {
  const hello = greeting(now)
  return name ? `${hello} from Dr Cat, ${name}.` : `${hello} from Dr Cat.`
}

export function studyGreeting(name?: string, withDrCat = true, now = Date.now()) {
  if (withDrCat) return drCatGreeting(name, now)
  const hello = greeting(now)
  return name ? `${hello}, ${name}.` : `${hello}.`
}

const DR_CAT_RIGHT = [
  'Meow! Good job, {name}. You’re almost as smart as me.',
  'Purr-fect, {name}! I’m doing a tiny happy dance.',
  'Meow meow, {name}. Clean reasoning. Dr Cat is proud of you.',
  'That’s the clue, {name}. Keep those whiskers sharp.',
]
const DR_CAT_WRONG = [
  'Don’t worry, my doctor, {name}. We’ll catch the next one.',
  'Meow, it’s okay, {name}. Missed it, but this is how the hard ones stick.',
  'A gentle miss, my doctor. Read the clue once more, then keep going, {name}.',
  'Wrong answers are just notes in Dr Cat’s chart, {name}. You’ve got this.',
]
const DR_CAT_SKIP = [
  'Skipped for now, {name}. I’ll keep this one warm for later.',
  'That’s fine, my doctor. Come back when you’re ready, {name}.',
]

function catLine(template: string, name?: string) {
  const n = name?.trim()
  if (n) return template.replaceAll('{name}', n)
  return template
    .replaceAll(', {name}', '')
    .replaceAll(' {name},', ',')
    .replaceAll('{name}, ', '')
    .replaceAll(' {name}', '')
    .replaceAll('{name}', '')
}

export function drCatReaffirmation(ok: boolean, pick: number, seed: string, name?: string) {
  const lines = pick < 0 ? DR_CAT_SKIP : ok ? DR_CAT_RIGHT : DR_CAT_WRONG
  let hash = 0
  for (const ch of seed) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  return catLine(lines[hash % lines.length], name)
}

export function studyInsights(p: Progress, catalog: CatalogItem[], now = Date.now(), threshold = DAILY_QUESTIONS) {
  const days = new Map<string, { questions: Set<string>; cards: Set<string>; correct: number; answered: number; task: boolean }>()
  const day = (at: number) => {
    const key = studyDate(at)
    if (!days.has(key)) days.set(key, { questions: new Set(), cards: new Set(), correct: 0, answered: 0, task: false })
    return days.get(key)!
  }
  const moduleAttempts = Object.values(p.modules ?? {}).flatMap((m) => {
    const attempts = m.attempts.filter((a) => a.pick >= 0).map((a) => ({ id: a.id, pick: a.pick, ok: a.ok, at: a.at }))
    if (attempts.length) return attempts
    return Object.entries(m.latest ?? {})
      .filter(([, status]) => !status.skipped && status.pick >= 0)
      .map(([id, status]) => ({ id, pick: status.pick, ok: status.ok, at: status.at }))
  })
  const attempts = [...p.tests.flatMap((t) => t.answers), ...moduleAttempts].filter((a) => a.pick >= 0)
  const unique = new Set(attempts.map((a) => a.id))
  const covered = catalog.filter((q) => unique.has(q.id)).length
  const latest = new Map<string, boolean>()
  let seconds = 0
  for (const t of [...p.tests].sort((a, b) => a.started - b.started)) {
    let previous = t.started
    for (const a of t.answers) {
      if (a.pick >= 0) latest.set(a.id, a.ok)
      if (a.at && a.at >= previous) {
        if (a.pick >= 0) {
          const d = day(a.at)
          d.questions.add(a.id)
          d.answered++
          d.correct += Number(a.ok)
          // Deliberately cap gaps: idle time and overnight exits aren't study time.
          seconds += Math.min(120, (a.at - previous) / 1000)
        }
        previous = a.at
      }
    }
  }
  for (const state of Object.values(p.modules ?? {})) {
    const rows = state.attempts.length
      ? state.attempts
      : Object.entries(state.latest ?? {}).map(([id, status]) => ({ id, ...status }))
    let previous = 0
    for (const attempt of [...rows].sort((a, b) => (a.at ?? 0) - (b.at ?? 0))) {
      if (attempt.pick >= 0) latest.set(attempt.id, attempt.ok)
      if (attempt.at && attempt.pick >= 0) {
        const d = day(attempt.at)
        d.questions.add(attempt.id)
        d.answered++
        d.correct += Number(attempt.ok)
        if (previous && attempt.at >= previous) seconds += Math.min(120, (attempt.at - previous) / 1000)
        previous = attempt.at
      }
    }
  }
  for (const item of p.tasks) if (item.done && item.completedAt) day(item.completedAt).task = true
  for (const card of p.cards) if (card.done && card.completedAt) day(card.completedAt).cards.add(card.text.trim().toLowerCase())
  const qualifies = (date: string) => {
    const d = days.get(date)
    return !!d && (d.questions.size >= threshold || d.cards.size >= DAILY_FLASHCARDS || d.task)
  }
  const today = studyDate(now)
  let current = 0
  for (let d = qualifies(today) ? today : shiftDate(today, -1); qualifies(d); d = shiftDate(d, -1)) current++
  let longest = 0, run = 0, last = ''
  for (const d of [...days.keys()].sort().filter((d) => d <= today && qualifies(d))) {
    run = last && shiftDate(last, 1) === d ? run + 1 : 1
    longest = Math.max(run, longest)
    last = d
  }
  const correct = attempts.filter((a) => a.ok).length
  const latestValues = [...latest.values()]
  const latestCorrect = latestValues.filter(Boolean).length
  const latestAnswered = latestValues.length
  return {
    unique, covered, latest, seconds, days, today, qualifies, current, longest, correct,
    answered: attempts.length,
    accuracy: attempts.length ? Math.round((100 * correct) / attempts.length) : null,
    latestCorrect,
    latestAnswered,
    latestAccuracy: latestAnswered ? Math.round((100 * latestCorrect) / latestAnswered) : null,
    coverage: catalog.length ? Math.round((100 * covered) / catalog.length) : null,
    completed: p.tests.filter((t) => t.done && t.answers.some((a) => a.pick >= 0)).length,
  }
}

export function coverageLabel(unique: number, bankSize: number) {
  if (!bankSize) return '—'
  if (!unique) return '0%'
  const pct = (100 * unique) / bankSize
  if (pct < 1) return '<1%'
  return `${Math.round(pct)}%`
}

export function scoreOf(t: Test) {
  const size = testSize(t)
  return size ? t.answers.filter((a) => a.ok).length * 100 / size : 0
}

export function comparableImprovement(test: Test, tests: Test[], catalog: CatalogItem[]) {
  const index = new Map(catalog.map((q) => [q.id, q]))
  const signature = (t: Test) => {
    const questions = t.ids.map((id) => index.get(id))
    if (questions.some((q) => !q)) return null
    const subjects = [...new Set(questions.map((q) => q!.subject))]
    const topics = [...new Set(questions.map((q) => q!.topic))]
    return subjects.length === 1 ? JSON.stringify([subjects[0], topics.sort()]) : null
  }
  const eligible = (t: Test) => t.done && testSize(t) >= SUBSTANTIVE_TEST && t.answers.length === testSize(t) && t.answers.every((a) => a.pick >= 0)
  const unseen = (t: Test) => {
    const prior = new Set(tests.filter((x) => x.started < t.started).flatMap((x) => x.answers.filter((a) => a.pick >= 0).map((a) => a.id)))
    return t.ids.every((id) => !prior.has(id))
  }
  if (!eligible(test) || !unseen(test)) return null
  const key = signature(test)
  if (!key) return null
  const previous = [...tests].sort((a, b) => b.started - a.started).find((t) =>
    t.started < test.started && eligible(t) && !!t.until === !!test.until &&
    t.ids.length === test.ids.length && signature(t) === key && unseen(t))
  return previous ? scoreOf(test) - scoreOf(previous) : null
}

export const milestones: Record<string, [string, string]> = {
  first: ['First Steps', 'Answer your first practice question.'],
  round: ['First Round', 'Complete your first test with submitted answers.'],
  q25: ['Building Momentum', 'Answer 25 unique questions.'],
  q100: ['Century', 'Answer 100 unique questions.'],
  q500: ['Half a Thousand', 'Answer 500 unique questions.'],
  q1000: ['The Thousand', 'Answer 1,000 unique questions.'],
  explorer: ['Subject Explorer', 'Practice across all seven question banks.'],
  consistent: ['Consistent Learner', 'Build a seven-day study streak.'],
  improvement: ['Comeback', 'Improve by at least 10 points on comparable unseen questions.'],
  revision: ['Revision Ready', 'Complete a scheduled study task.'],
  reasoning: ['Clinical Reasoning', 'Get a question-specific explanation from Dr Cat.'],
}

export function awardMilestones(p: Progress, catalog: CatalogItem[], paid: boolean, now = Date.now()) {
  const s = studyInsights(p, catalog, now)
  const earned = p.achievements ??= {}
  const award = (key: string, pass: boolean) => { if (pass) earned[key] ??= now }
  award('first', s.unique.size > 0)
  award('round', p.tests.some((t) => t.done && t.answers.length === testSize(t) && t.answers.some((a) => a.pick >= 0)))
  for (const n of [25, 100, 500, 1000]) award(`q${n}`, s.unique.size >= n)
  award('consistent', s.longest >= 7)
  award('revision', p.tasks.some((t) => t.done && !!t.completedAt && /^\d{4}-\d{2}-\d{2}$/.test(t.detail)))
  for (const subject of BANK_SUBJECTS) {
    const questions = catalog.filter((q) => q.subject === subject)
    award(`subject:${subject}`, paid && questions.length > 0 && questions.every((q) => s.unique.has(q.id)))
  }
  award('explorer', BANK_SUBJECTS.every((subject) => catalog.some((q) => q.subject === subject && s.unique.has(q.id))))
  const latest = p.tests[0]
  if (latest?.done) {
    award('improvement', (comparableImprovement(latest, p.tests, catalog) ?? 0) >= 10)
    award(`score:${latest.sessionId ?? latest.started}`, testSize(latest) >= SUBSTANTIVE_TEST &&
      latest.answers.length === testSize(latest) && latest.answers.every((a) => a.pick >= 0) && scoreOf(latest) >= 90)
  }
}

export function milestoneName(key: string) {
  return milestones[key]?.[0] ?? (key.startsWith('subject:') ? `${key.slice(8)} complete` : 'Outstanding round')
}
