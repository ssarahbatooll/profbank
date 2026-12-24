import { describe, expect, it } from 'vitest'
import { fresh } from './engine'
import { filterPool, latestByQuestion, moduleStats } from './module-practice'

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
})