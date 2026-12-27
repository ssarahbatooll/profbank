import { describe, expect, it } from 'vitest'
import { display, fresh, sample, change } from './engine'
import { mergeQuestions, revealQuestion } from './review-payload'

describe('review payload after answer', () => {
  it('does not treat a stripped question as reviewable', () => {
    const started = change(fresh(), { op: 'start', count: 1 }, sample)
    const id = started.tests[0].ids[0]
    const hidden = display(started, sample).find((q) => q.id === id)
    expect(hidden?.answer).toBeUndefined()
    expect(revealQuestion(hidden!)).toBeNull()
  })

  it('keeps the answered question reviewable after merging the server review', () => {
    const started = change(fresh(), { op: 'start', count: 1 }, sample)
    const id = started.tests[0].ids[0]
    const hiddenBank = display(started, sample)
    const answered = change(started, { op: 'answer', id, pick: sample.find((q) => q.id === id)!.answer }, sample)
    const revealed = display(answered, sample).find((q) => q.id === id)!
    const merged = mergeQuestions(hiddenBank, [revealed])
    const q = merged.find((item) => item.id === id)
    expect(q?.answer).toBe(revealed.answer)
    expect(q?.why).toBeTruthy()
    expect(q?.stem).toBeTruthy()
  })

  it('does not drop a revealed answer when a later stripped copy arrives', () => {
    const started = change(fresh(), { op: 'start', count: 1 }, sample)
    const id = started.tests[0].ids[0]
    const answered = change(started, { op: 'answer', id, pick: sample.find((q) => q.id === id)!.answer }, sample)
    const revealed = display(answered, sample).find((q) => q.id === id)!
    const stripped = display(started, sample).find((q) => q.id === id)!
    const merged = mergeQuestions([revealed], [stripped])
    expect(merged.find((item) => item.id === id)?.answer).toBe(revealed.answer)
    expect(merged.find((item) => item.id === id)?.why).toBe(revealed.why)
  })
})