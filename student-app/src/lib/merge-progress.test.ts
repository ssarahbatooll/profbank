import { describe, expect, it } from 'vitest'
import { mergeProgress } from './merge-progress'

describe('mergeProgress', () => {
  it('keeps answers and flags from two signed-in screens', () => {
    const merged = mergeProgress(
      {
        tests: [
          {
            ids: ['q1', 'q2'],
            answers: [{ id: 'q1', pick: 1, ok: true, at: 20 }],
            started: 10,
            until: 0,
            done: false,
            sessionId: 'local',
          },
        ],
        notes: { q1: 'local note' },
        flags: ['q1'],
        cards: [],
        tasks: [],
        modules: {
          'Medicine I::Cardiology': {
            ids: ['a', 'b'],
            index: 1,
            latest: { b: { pick: 1, ok: true, skipped: false, at: 20 } },
            attempts: [{ id: 'b', pick: 1, ok: true, skipped: false, at: 20, mutationId: 'm2' }],
          },
        },
      },
      {
        tests: [
          {
            ids: ['q3'],
            answers: [{ id: 'q3', pick: 0, ok: false, at: 15 }],
            started: 12,
            until: 0,
            done: true,
            sessionId: 'remote',
          },
        ],
        notes: { q3: 'remote note' },
        flags: ['q3'],
        cards: [],
        tasks: [],
        modules: {
          'Medicine I::Cardiology': {
            ids: ['a', 'b'],
            index: 0,
            latest: { a: { pick: 0, ok: false, skipped: false, at: 10 } },
            attempts: [{ id: 'a', pick: 0, ok: false, skipped: false, at: 10, mutationId: 'm1' }],
          },
        },
      },
    )
    expect(merged.tests).toHaveLength(2)
    expect(merged.tests[0]?.answers[0]?.id).toBe('q1')
    expect(merged.flags).toEqual(['q1', 'q3'])
    expect(merged.notes.q1).toBe('local note')
    expect(merged.notes.q3).toBe('remote note')
    expect(merged.modules?.['Medicine I::Cardiology']?.latest.a?.ok).toBe(false)
    expect(merged.modules?.['Medicine I::Cardiology']?.latest.b?.ok).toBe(true)
  })
})
