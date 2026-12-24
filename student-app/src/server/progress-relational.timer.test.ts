import { describe, expect, it } from 'vitest'
import { serverTimeExpired } from './progress-relational'

describe('serverTimeExpired', () => {
  it('uses server clock for deadline', () => {
    const past = Date.now() - 1000
    const future = Date.now() + 60_000
    expect(serverTimeExpired(past)).toBe(true)
    expect(serverTimeExpired(future)).toBe(false)
  })
})