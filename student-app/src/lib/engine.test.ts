import { describe, expect, it } from 'vitest'
import { change, display, fresh, sample } from './engine'

describe('demo tutor flow', () => {
  it('hides keys until answered and filters incorrect pool', () => {
    const start = change(fresh(), { op: 'start', count: 1 }, sample)
    let p = start
    const id = p.tests[0].ids[0]
    const hidden = display(p, sample).find((q) => q.id === id)
    expect(hidden).toBeDefined()
    expect(hidden).not.toHaveProperty('answer')

    const wrong = sample.find((q) => q.id === id)!.answer === 0 ? 1 : 0
    p = change(p, { op: 'answer', id, pick: wrong }, sample)
    const revealed = display(p, sample).find((q) => q.id === id)
    expect(revealed?.why).toBeTruthy()

    p = change(p, { op: 'note', id, text: 'hello' }, sample)
    expect(p.notes[id]).toBe('hello')

    p = change(p, { op: 'start', pool: 'Incorrect' }, sample)
    expect(p.tests[0].ids).toEqual([id])
  })
})

describe('custom tests', () => {
  it('filters by multiple subjects and allows more than 40 questions', () => {
    const bank = Array.from({ length: 50 }, (_, i) => ({
      ...sample[i % sample.length],
      id: `q-${i}`,
      subject: i < 45 ? 'Medicine I' : 'Surgery I',
    }))
    const p = change(fresh(), { op: 'start', subjects: ['Medicine I'], count: 45, maxCount: 200 }, bank)
    expect(p.tests[0].ids).toHaveLength(45)
    expect(p.tests[0].ids.every((id) => bank.find((q) => q.id === id)?.subject === 'Medicine I')).toBe(true)
  })
})

describe('timer', () => {
  it('rejects answers after deadline', () => {
    const p = change(fresh(), { op: 'start', timed: true }, sample)
    p.tests[0].until = 1
    expect(() =>
      change(p, { op: 'answer', pick: 1, id: p.tests[0].ids[0] }, sample),
    ).toThrow(/Time expired/)
  })
})