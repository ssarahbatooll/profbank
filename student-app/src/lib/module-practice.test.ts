import { describe, expect, it } from 'vitest'
import { fresh } from './engine'
import { filterPool, latestByQuestion, moduleScore, moduleStats } from './module-practice'

describe('module practice stats', () => {
  it('counts unique attempts without inflating repeats', () => {
    const p = fresh()
    p.modules = {
      'Medicine I': {
        ids: ['a', 'b', 'c'],
        index: 1,
        latest: {
          a: { pick: 1, ok: true, skipped: false, at: 1 },
          b: { pick: 0, ok: false, skipped: false, at: 2 },
        },
        attempts: [
          { id: 'a', pick: 0, ok: false, skipped: false, at: 1 },
          { id: 'a', pick: 1, ok: true, skipped: false, at: 3 },
        ],
      },
    }
    const catalog = [
      { id: 'a', subject: 'Medicine I' },
      { id: 'b', subject: 'Medicine I' },
      { id: 'c', subject: 'Medicine I' },
    ]
    const stats = moduleStats('Medicine I', catalog, p)
    expect(stats.attempted).toBe(2)
    expect(stats.remaining).toBe(1)
    expect(stats.accuracy).toBe(50)
    expect(latestByQuestion(p).get('a')?.ok).toBe(true)
    expect(filterPool(['a', 'b', 'c'], 'Incorrect', p)).toEqual(['b'])
  })

  it('treats topic sessions as a started module', () => {
    const p = fresh()
    p.modules = {
      'Paediatrics::Nutrition': {
        ids: ['n1'],
        index: 0,
        latest: { n1: { pick: 0, ok: true, skipped: false, at: 1 } },
        attempts: [],
      },
    }
    const stats = moduleStats('Paediatrics', [{ id: 'n1', subject: 'Paediatrics' }], p)
    expect(stats.started).toBe(true)
    expect(stats.attempted).toBe(1)
  })

  it('scores a finished topic from latest attempts', () => {
    expect(
      moduleScore({
        ids: ['a', 'b', 'c'],
        latest: {
          a: { pick: 1, ok: true, skipped: false, at: 1 },
          b: { pick: -1, ok: false, skipped: true, at: 2 },
        },
      }),
    ).toEqual({ total: 3, attempted: 2, skipped: 1, correct: 1, incorrect: 0, answered: 1, unanswered: 1, accuracy: 100, score: 33 })
  })
})