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

    p = change(p, { op: 'answer', id, pick: -1 }, sample)
    const revealed = display(p, sample).find((q) => q.id === id)
    expect(revealed?.why).toBeTruthy()

    p = change(p, { op: 'note', id, text: 'hello' }, sample)
    expect(p.notes[id]).toBe('hello')

    p = change(p, { op: 'start', pool: 'Incorrect' }, sample)
    expect(p.tests[0].ids).toEqual([id])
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