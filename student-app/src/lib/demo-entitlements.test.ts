import { describe, expect, it } from 'vitest'
import { resolveEntitlements, uniqueDemoAttempts } from './demo-entitlements'

describe('demo entitlements', () => {
  it('demo gets 15 questions per module and 3 medai', () => {
    const e = resolveEntitlements({ guest: false, plan: 'demo', expires: null, demoMedaiUsed: 2 })
    expect(e.questionLimit).toBe(15)
    expect(e.questionAccess).toBe('demo_pool')
    expect(e.medaiLiveRemaining).toBe(1)
  })

  it('counts unique attempts', () => {
    const ids = uniqueDemoAttempts({
      tests: [{ ids: ['a'], answers: [{ id: 'a', pick: 0, ok: true }], started: 0, until: 0, done: true }],
    })
    expect(ids.size).toBe(1)
  })
})