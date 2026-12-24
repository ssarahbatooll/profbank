import { describe, expect, it } from 'vitest'
import { questionContentHash } from './question-hash'

describe('question content hash', () => {
  it('matches the audit serialization for a known published item shape', () => {
    const hash = questionContentHash({
      stem: 'Stem',
      choices: ['A1', 'B1', 'C1'],
      answer: 2,
      why: 'Because C.',
      ref: 'Book p.1',
    })
    expect(hash).toHaveLength(64)
    expect(
      questionContentHash({
        stem: 'Stem',
        choices: ['A1', 'B1', 'C1', '', ''],
        answer: 2,
        why: 'Because C.',
        ref: 'Book p.1',
      }),
    ).toBe(hash)
  })
})
