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

    p = change(p, { op: 'highlight', id, spans: [{ field: 'stem', start: 0, end: 4 }] }, sample)
    expect(p.highlights?.[id]).toEqual([{ field: 'stem', start: 0, end: 4 }])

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
      stem: `Unique stem ${i}`,
    }))
    const p = change(fresh(), { op: 'start', subjects: ['Medicine I'], count: 45, maxCount: 200 }, bank)
    expect(p.tests[0].ids).toHaveLength(45)
    expect(p.tests[0].ids.every((id) => bank.find((q) => q.id === id)?.subject === 'Medicine I')).toBe(true)
  })

  it('takes the requested number of questions from each book', () => {
    const bank = Array.from({ length: 40 }, (_, i) => ({
      ...sample[i % sample.length],
      id: `q-${i}`,
      subject: i < 20 ? 'Medicine I' : 'Surgery I',
      topic: i < 20 ? 'Dermatology' : 'Breast',
      stem: `Book stem ${i}`,
    }))
    const p = change(fresh(), {
      op: 'start',
      bookCounts: { 'Medicine I': 4, 'Surgery I': 3 },
      count: 7,
      maxCount: 200,
    }, bank)
    const picked = p.tests[0].ids.map((id) => bank.find((q) => q.id === id)!)
    expect(picked).toHaveLength(7)
    expect(picked.filter((q) => q.subject === 'Medicine I')).toHaveLength(4)
    expect(picked.filter((q) => q.subject === 'Surgery I')).toHaveLength(3)
  })

  it('takes the requested number of questions from each main topic in one book', () => {
    const bank = [
      ...Array.from({ length: 10 }, (_, i) => ({
        ...sample[i % sample.length],
        id: `p-${i}`,
        subject: 'Medicine I',
        topic: 'Obstructive Lung Diseases',
        stem: `Pulmonology stem ${i}`,
      })),
      ...Array.from({ length: 10 }, (_, i) => ({
        ...sample[i % sample.length],
        id: `c-${i}`,
        subject: 'Medicine I',
        topic: 'Coronary Artery Diseases',
        stem: `Cardiology stem ${i}`,
      })),
    ]
    const p = change(fresh(), {
      op: 'start',
      subject: 'Medicine I',
      subjects: ['Medicine I'],
      topicCounts: { Pulmonology: 2, Cardiology: 5 },
      count: 7,
      maxCount: 200,
    }, bank)
    const picked = p.tests[0].ids.map((id) => bank.find((q) => q.id === id)!)
    expect(picked.filter((q) => q.topic === 'Obstructive Lung Diseases')).toHaveLength(2)
    expect(picked.filter((q) => q.topic === 'Coronary Artery Diseases')).toHaveLength(5)
  })

  it('keeps one copy of a repeated stem in a mixed test', () => {
    const bank = [
      { ...sample[0], id: 'm1', subject: 'Medicine I', stem: 'Shared mixed stem' },
      { ...sample[0], id: 's1', subject: 'Surgery I', stem: 'Shared mixed stem' },
      { ...sample[0], id: 's2', subject: 'Surgery I', stem: 'Unique surgery stem' },
    ]
    const p = change(fresh(), { op: 'start', subjects: ['Medicine I', 'Surgery I'], count: 3, maxCount: 200 }, bank)
    const stems = p.tests[0].ids.map((id) => bank.find((q) => q.id === id)!.stem)
    expect(new Set(stems).size).toBe(stems.length)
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