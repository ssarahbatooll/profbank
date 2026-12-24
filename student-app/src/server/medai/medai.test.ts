import { describe, expect, it } from 'vitest'
import { attemptForQuestion, buildMedaiInputPayload } from './context'
import { resolveMedaiAccess } from './entitlements'
import { fresh } from '@/lib/engine'

describe('medai entitlements', () => {
  const settings = {
    per_user_monthly_requests: 300,
    per_user_daily_requests: 50,
    demo_lifetime_requests: 3,
    global_budget_usd_micro: 5_000_000,
    max_output_tokens: 1200,
  }

  it('demo allows 3 lifetime requests', () => {
    const a = resolveMedaiAccess({
      plan: 'demo',
      expires: null,
      demoMedaiUsed: 2,
      settings,
    })
    expect(a.allowed).toBe(true)
    expect(a.tier).toBe('demo')
    const blocked = resolveMedaiAccess({
      plan: 'demo',
      expires: null,
      demoMedaiUsed: 3,
      settings,
    })
    expect(blocked.allowed).toBe(false)
  })

  it('standard paid has no medai', () => {
    const future = new Date(Date.now() + 86400000).toISOString()
    const a = resolveMedaiAccess({
      plan: 'standard',
      expires: future,
      demoMedaiUsed: 0,
      settings,
    })
    expect(a.allowed).toBe(false)
  })
})

describe('medai context', () => {
  it('tracks student pick on question', () => {
    const p = fresh()
    p.tests = [
      {
        started: 1,
        until: 0,
        done: false,
        ids: ['q1'],
        answers: [{ id: 'q1', pick: 1, ok: false }],
      },
    ]
    const attempt = attemptForQuestion(p, 'q1')
    expect(attempt?.selectedIndex).toBe(1)
    expect(attempt?.answeredCorrectly).toBe(false)
  })

  it('builds grounded payload', () => {
    const payload = buildMedaiInputPayload(
      {
        id: 'q1',
        subject: 'Medicine I',
        topic: 'Cardio',
        stem: 'Stem',
        choices: ['A', 'B', 'C'],
        officialAnswerIndex: 0,
        officialAnswerLetter: 'a',
        reviewedExplanation: 'Because A',
        unverifiedExplanation: null,
        explanationStatus: 'clinically_approved',
        reference: 'Ref',
        examples: [],
      },
      'Explain',
      [],
    )
    expect(payload.question.id).toBe('q1')
    expect(payload.student_message).toBe('Explain')
  })
})