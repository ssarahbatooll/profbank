import { describe, expect, it } from 'vitest'
import { resolveEntitlements, uniqueDemoAttempts } from './demo-entitlements'

describe('study entitlements', () => {
  it('gives signed-in users the full bank and MedAI', () => {
    const e = resolveEntitlements({ guest: false, plan: 'demo', expires: null, demoMedaiUsed: 2 })
    expect(e.questionAccess).toBe('full')
    expect(e.paid).toBe(true)
    expect(e.medaiEnabled).toBe(true)
  })

  it('keeps the full bank when Dr Cat is off', () => {
    const e = resolveEntitlements({ guest: false, plan: 'standard', expires: null, demoMedaiUsed: 0 })
    expect(e.questionAccess).toBe('full')
    expect(e.paid).toBe(true)
    expect(e.medaiEnabled).toBe(false)
    expect(e.communityAccess).toBe('full')
    expect(e.paid).toBe(true)
  })

  it('counts unique attempts', () => {
    const ids = uniqueDemoAttempts({
      tests: [{ ids: ['a'], answers: [{ id: 'a', pick: 0, ok: true }], started: 0, until: 0, done: true }],
    })
    expect(ids.size).toBe(1)
  })
})
