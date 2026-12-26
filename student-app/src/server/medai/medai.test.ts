import { describe, expect, it } from 'vitest'
import { attemptForQuestion, buildMedaiInputPayload } from './context'
import { medaiSearchTerms } from './retrieve'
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

  it('gives signed-in users MedAI without a commercial plan', () => {
    const a = resolveMedaiAccess({
      plan: 'demo',
      expires: null,
      demoMedaiUsed: 2,
      settings,
    })
    expect(a.allowed).toBe(true)
    expect(a.tier).toBe('medai_paid')
    const later = resolveMedaiAccess({
      plan: 'standard',
      expires: null,
      demoMedaiUsed: 3,
      settings,
    })
    expect(later.allowed).toBe(false)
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

  it('reads a module attempt when explaining a question', () => {
    const p = fresh()
    p.modules = {
      'Paediatrics::Nutrition': {
        ids: ['q1'],
        index: 0,
        latest: { q1: { pick: 3, ok: true, skipped: false, at: 1 } },
        attempts: [],
      },
    }
    expect(attemptForQuestion(p, 'q1')?.selectedIndex).toBe(3)
  })
})

describe('medai retrieval terms', () => {
  it('keeps clinical keywords from a student question', () => {
    expect(medaiSearchTerms('Explain breastfeeding initiation within 1 hour')).toEqual([
      'breastfeeding',
      'initiation',
      'within',
      'hour',
    ])
  })
})