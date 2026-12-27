import { describe, expect, it } from 'vitest'
import { fresh } from './engine'
import {
  dailyStudyProgress,
  drCatMistakeRecap,
  firstUnansweredIndex,
  previousTopicComparison,
  questionTimings,
  weakAreas,
} from './results-insights'

describe('results insights', () => {
  it('ranks weak subtopics and slow questions', () => {
    expect(
      weakAreas(
        [
          { id: 'a', pick: 0, ok: false },
          { id: 'b', pick: 1, ok: true },
          { id: 'c', pick: 0, ok: false },
        ],
        (id) => (id === 'b' ? 'Lung Cancer' : 'Obstructive Lung Diseases'),
      ),
    ).toEqual([{ topic: 'Obstructive Lung Diseases', missed: 2, answered: 2, accuracy: 0 }])

    expect(
      questionTimings([
        { id: 'a', at: 1_000, pick: 0, ok: true },
        { id: 'b', at: 21_000, pick: 1, ok: false },
        { id: 'c', at: 26_000, pick: 0, ok: true },
      ]).map((row) => row.id),
    ).toEqual(['b', 'c'])
  })

  it('compares the latest topic session with the previous one', () => {
    const comparison = previousTopicComparison([
      { id: 'a', at: 1_000, pick: 0, ok: false },
      { id: 'b', at: 2_000, pick: 1, ok: false },
      { id: 'a', at: 1_000 + 40 * 60_000, pick: 1, ok: true },
      { id: 'b', at: 2_000 + 40 * 60_000, pick: 1, ok: true },
    ])
    expect(comparison).toEqual({ previousAccuracy: 0, currentAccuracy: 100, delta: 100 })
    expect(
      previousTopicComparison([
        { id: 'a', at: 1_000, pick: 0, ok: false },
        { id: 'a', at: 2_000, pick: 1, ok: true },
      ]),
    ).toEqual({ previousAccuracy: 0, currentAccuracy: 100, delta: 100 })
  })

  it('finds the next unanswered question and writes a short recap', () => {
    expect(firstUnansweredIndex(['a', 'b', 'c'], { a: {}, c: {} })).toBe(1)
    expect(drCatMistakeRecap([{ id: 'a', topic: 'Asthma', why: 'Oxygen comes first. Then steroids.' }], 'Arsalan')?.lines[0]).toContain('Oxygen comes first.')
  })

  it('reports streak and daily goal progress', () => {
    const progress = fresh()
    const today = Date.now()
    progress.tests = [{
      ids: ['q1'],
      answers: [{ id: 'q1', pick: 0, ok: true, at: today }],
      started: today - 1000,
      until: 0,
      done: true,
    }]
    const daily = dailyStudyProgress(progress, [{ id: 'q1', subject: 'Medicine I', topic: 'Pulmonology' }], today)
    expect(daily.goal).toBe(5)
    expect(daily.answered).toBe(1)
  })
})
