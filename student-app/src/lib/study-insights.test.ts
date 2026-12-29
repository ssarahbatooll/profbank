import { describe, expect, it } from 'vitest'
import { fresh, type Test } from './engine'
import { awardMilestones, comparableImprovement, coverageLabel, drCatGreeting, drCatReaffirmation, examDays, greeting, studyDate, studyGreeting, studyInsights } from './study-insights'

const start = Date.parse('2026-12-22T18:55:00Z')
const round = (answers: Test['answers'], started = start): Test => ({
  ids: answers.map((a) => a.id), answers, started, until: 0, done: true,
})

describe('Karachi study calendar', () => {
  it('uses the same day boundary for exam, greeting, and activity', () => {
    expect(studyDate(start)).toBe('2026-12-22')
    expect(studyDate(start + 5 * 60_000)).toBe('2026-12-23')
    expect(examDays('2026-12-23', start)).toBe(1)
    expect(examDays('2026-12-23', start + 5 * 60_000)).toBe(0)
    expect(greeting(start)).toBe('Good night')
    expect(greeting(start + 5 * 60_000)).toBe('Good night')
    expect(greeting(Date.parse('2026-12-23T03:00:00Z'))).toBe('Good morning')
    expect(greeting(Date.parse('2026-12-23T08:00:00Z'))).toBe('Good afternoon')
    expect(greeting(Date.parse('2026-12-23T13:00:00Z'))).toBe('Good evening')
    expect(drCatGreeting('va500ke', Date.parse('2026-12-23T03:00:00Z'))).toBe('Good morning from Dr Cat, va500ke.')
    expect(studyGreeting('Taimoor', false, Date.parse('2026-12-23T03:00:00Z'))).toBe('Good morning, Taimoor.')
    expect(examDays('2026-12-22', start + 5 * 60_000)).toBeNull()
  })

  it('gives Dr Cat notes for right and wrong answers', () => {
    expect(drCatReaffirmation(true, 1, 'q1', 'Arsalan')).toMatch(/Meow|Purr-fect|happy dance|whiskers|reasoning/)
    expect(drCatReaffirmation(true, 1, 'q1', 'Arsalan')).toContain('Arsalan')
    expect(drCatReaffirmation(false, 0, 'q1', 'Arsalan')).toMatch(/my doctor|okay|stick|chart/)
    expect(drCatReaffirmation(false, 0, 'q1', 'Arsalan')).not.toMatch(/kitten/i)
    expect(drCatReaffirmation(false, -1, 'q1', 'Arsalan')).not.toMatch(/kitten/i)
    expect(drCatReaffirmation(false, 0, 'q1', 'Arsalan')).toContain('Arsalan')
    expect(drCatReaffirmation(false, -1, 'q1', 'Arsalan')).toMatch(/Skipped|ready/)
    expect(drCatReaffirmation(true, 1, 'q1')).not.toMatch(/\{name\}/)
    expect(drCatReaffirmation(false, 0, 'q1')).not.toMatch(/\{name\}/)
  })

  it('excludes skips, undated legacy answers, and duplicate questions from the daily threshold', () => {
    const p = fresh()
    p.tests = [round([
      { id: 'legacy', ok: true, pick: 1 },
      { id: 'a', ok: true, pick: 1, at: start + 1000 },
      { id: 'a', ok: false, pick: 0, at: start + 2000 },
      { id: 'b', ok: false, pick: -1, at: start + 3000 },
    ])]
    const catalog = [{ id: 'a', subject: 'Medicine I', topic: 'Demo' }]
    let s = studyInsights(p, catalog, start + 10_000, 2)
    expect(s.answered).toBe(3)
    expect(s.unique.size).toBe(2)
    expect(s.covered).toBe(1)
    expect(s.days.get('2026-12-22')?.questions.size).toBe(1)
    expect(s.current).toBe(0)
    p.tasks.push({ text: 'Revision', detail: '2026-12-23', done: true, completedAt: start + 5 * 60_000 })
    s = studyInsights(p, catalog, start + 10 * 60_000, 2)
    expect(s.current).toBe(1)
    expect(s.longest).toBe(1)
  })

  it('counts module latest answers after reload and ignores empty finished tests', () => {
    const p = fresh()
    p.tests = [
      round([{ id: 'a', pick: 0, ok: true, at: start + 1000 }]),
      { ids: ['b', 'c'], answers: [], started: start + 2000, until: 0, done: true },
    ]
    p.modules = {
      'Paediatrics::Nutrition': {
        ids: ['p1'],
        index: 0,
        latest: { p1: { pick: 1, ok: false, skipped: false, at: start + 3000 } },
        attempts: [],
      },
    }
    const catalog = [
      { id: 'a', subject: 'Medicine I', topic: 'Demo' },
      { id: 'p1', subject: 'Paediatrics', topic: 'Nutrition' },
    ]
    const s = studyInsights(p, catalog, start + 10_000)
    expect(s.unique.size).toBe(2)
    expect(s.covered).toBe(2)
    expect(s.completed).toBe(1)
    expect(s.accuracy).toBe(50)
    expect(s.latestAccuracy).toBe(50)
    expect(coverageLabel(6, 5680)).toBe('<1%')
    expect(coverageLabel(0, 5680)).toBe('0%')
  })

  it('does not count long inactive gaps as time spent studying', () => {
    const p = fresh()
    p.tests = [round([{ id: 'a', pick: 0, ok: true, at: start + 5 * 60 * 60_000 }])]
    expect(studyInsights(p, []).seconds).toBe(120)
  })
})

describe('earned milestones', () => {
  const makeTest = (prefix: string, count: number, correct: number, time: number) => round(Array.from({ length: count }, (_, i) =>
    ({ id: `${prefix}${i}`, pick: 0, ok: i < correct, at: time + i + 1 })), time)

  it('compares substantive unseen tests only when mode, scope and size match', () => {
    const older = makeTest('old', 10, 5, start)
    const later = makeTest('new', 10, 7, start + 5000)
    const catalog = [...older.ids, ...later.ids].map((id) => ({ id, subject: 'Medicine I', topic: 'Respiratory medicine' }))
    expect(comparableImprovement(later, [older, later], catalog)).toBe(20)
    expect(comparableImprovement({ ...later, until: 1 }, [older, later], catalog)).toBeNull()
    expect(comparableImprovement({ ...older, started: later.started }, [older, later], catalog)).toBeNull()
    expect(comparableImprovement(later, [older, later], catalog.map((q) => ({ ...q, topic: q.id.startsWith('old') ? 'Heart' : q.topic })))).toBeNull()
  })

  it('retains the original event time and does not award perfect scores on tiny tests', () => {
    const p = fresh()
    p.tests = [makeTest('small', 3, 3, start)]
    awardMilestones(p, [], false, start + 1000)
    expect(p.achievements?.first).toBe(start + 1000)
    expect(Object.keys(p.achievements ?? {}).some((key) => key.startsWith('score:'))).toBe(false)
    p.tests.unshift(makeTest('large', 10, 10, start + 2000))
    awardMilestones(p, [], false, start + 3000)
    expect(p.achievements?.first).toBe(start + 1000)
    expect(p.achievements?.[`score:${start + 2000}`]).toBe(start + 3000)
  })
})
