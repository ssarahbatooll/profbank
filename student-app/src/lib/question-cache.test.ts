import { describe, expect, it } from 'vitest'
import { nearbyIds, rememberQuestions } from './question-cache'

describe('question cache', () => {
  it('keeps a bounded nearby window', () => {
    expect(nearbyIds(['a', 'b', 'c', 'd', 'e', 'f'], 2)).toEqual(['b', 'c', 'd', 'e', 'f'])
  })

  it('does not grow without bound', () => {
    const cache = new Map()
    rememberQuestions(
      cache,
      Array.from({ length: 60 }, (_, i) => ({
        id: String(i),
        subject: 'Medicine I',
        topic: 't',
        stem: 's',
        choices: ['a'],
      })),
    )
    expect(cache.size).toBe(48)
    expect(cache.has('0')).toBe(false)
    expect(cache.has('59')).toBe(true)
  })
})
