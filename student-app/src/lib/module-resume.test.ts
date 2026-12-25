import { describe, expect, it } from 'vitest'
import { nextEligibleIndex, resumeModuleIndex } from './module-resume'

describe('module resume after a question is unpublished', () => {
  it('keeps an answered unavailable question so review remains reachable', () => {
    expect(
      nextEligibleIndex(['a', 'b', 'c'], 1, new Set(['a', 'c']), { b: { pick: 0 } }),
    ).toBe(1)
  })

  it('moves an unanswered unavailable question to the next eligible item', () => {
    expect(nextEligibleIndex(['a', 'b', 'c'], 1, new Set(['a', 'c']), {})).toBe(2)
  })

  it('does not reshuffle remaining positions', () => {
    const ids = ['a', 'b', 'c', 'd']
    expect(nextEligibleIndex(ids, 0, new Set(['a', 'c', 'd']), {})).toBe(0)
    expect(ids).toEqual(['a', 'b', 'c', 'd'])
  })

  it('resumes at the next unanswered question', () => {
    expect(resumeModuleIndex(['a', 'b', 'c'], { a: {}, b: {} }, 0)).toBe(2)
    expect(resumeModuleIndex(['a', 'b'], { a: {}, b: {} }, 1)).toBe(1)
  })
})
