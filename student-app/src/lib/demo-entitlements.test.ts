import { describe, expect, it } from 'vitest'
import { resolveEntitlements, uniqueDemoAttempts } from './demo-entitlements'

describe('demo entitlements', () => {
  it('guest gets 3 questions', () => {
    const e = resolveEntitlements({ guest: true, plan: 'demo', expires: null, demoMedaiUsed: 0 })
    expect(e.questionLimit).toBe(3)
    expect(e.questionAccess).toBe('guest_sample')
  })

  it('registered demo gets 35 questions and 5 medai', () => {
    const e = resolveEntitlements({ guest: false, plan: 'demo', expires: null, demoMedaiUsed: 2 })
    expect(e.questionLimit).toBe(35)
    expect(e.medaiLiveRemaining).toBe(3)
  })

  it('counts unique attempts', () => {
    const ids = uniqueDemoAttempts({
      tests: [{ ids: ['a'], answers: [{ id: 'a', pick: 0, ok: true }], started: 0, until: 0, done: true }],
    })
    expect(ids.size).toBe(1)
  })
})