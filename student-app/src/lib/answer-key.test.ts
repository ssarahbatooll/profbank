import { describe, expect, it } from 'vitest'
import { parseAnswerKey, requireAnswerIndex } from './answer-key'

const choices = ['Alpha', 'Beta', 'Gamma', 'Delta']

describe('answer key parsing', () => {
  it('accepts a single letter that points at a present option', () => {
    expect(parseAnswerKey('c', choices)).toEqual({ ok: true, index: 2, letter: 'C' })
    expect(parseAnswerKey(1, choices)).toEqual({ ok: true, index: 1, letter: 'B' })
  })

  it.each([
    [undefined, 'missing'],
    [null, 'missing'],
    ['', 'missing'],
    ['   ', 'missing'],
    ['A/B', 'ambiguous'],
    ['A,B', 'ambiguous'],
    ['A or B', 'ambiguous'],
    ['AB', 'ambiguous'],
    ['Z', 'not_a_letter'],
    ['1.0', 'ambiguous'],
    [1.5, 'not_a_letter'],
    ['E', 'missing_option'],
    [4, 'missing_option'],
    [-1, 'out_of_range'],
    [9, 'out_of_range'],
  ] as const)('rejects %j as %s and never defaults to A', (raw, reason) => {
    const result = parseAnswerKey(raw, choices)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.reason).toBe(reason)
    expect(() => requireAnswerIndex(raw, choices)).toThrow(/Invalid answer key/)
  })

  it('rejects a key whose option text is blank', () => {
    expect(parseAnswerKey('B', ['Alpha', '  ', 'Gamma'])).toEqual({ ok: false, reason: 'missing_option' })
  })
})
