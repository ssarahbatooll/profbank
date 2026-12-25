import { describe, expect, it } from 'vitest'
import { mergeRelationalTests } from './progress-relational'
import type { Progress, Test } from '@/lib/engine'

describe('mergeRelationalTests', () => {
  it('dedupes by sessionId and sorts by started desc', () => {
    const base: Progress = {
      tests: [
        {
          sessionId: 'a',
          ids: ['q1'],
          answers: [],
          started: 100,
          until: 0,
          done: true,
        },
      ],
      notes: {},
      flags: [],
      cards: [],
      tasks: [],
    }
    const relational: Test[] = [
      {
        sessionId: 'a',
        ids: ['q1'],
        answers: [],
        started: 100,
        until: 0,
        done: true,
      },
      {
        sessionId: 'b',
        ids: ['q2'],
        answers: [{ id: 'q2', pick: 0, ok: false, at: 210 }],
        started: 200,
        until: 0,
        done: true,
      },
      {
        sessionId: 'empty',
        ids: ['q3'],
        answers: [],
        started: 300,
        until: 0,
        done: true,
      },
    ]
    const merged = mergeRelationalTests(base, relational)
    expect(merged.tests).toHaveLength(2)
    expect(merged.tests[0].sessionId).toBe('b')
    expect(merged.tests.some((test) => test.sessionId === 'empty')).toBe(false)
  })
})