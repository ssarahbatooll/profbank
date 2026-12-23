import { choicesFromOptions, answerIndexFromKey, sourceToItemFields } from './source-parse'
import { describe, expect, it } from 'vitest'

describe('source-parse', () => {
  it('maps options and key', () => {
    const choices = choicesFromOptions({ a: 'One', b: 'Two', c: 'Three' })
    expect(choices).toEqual(['One', 'Two', 'Three'])
    expect(answerIndexFromKey('b', 3)).toBe(1)
  })

  it('builds item fields', () => {
    const f = sourceToItemFields({
      source_id: 'MED1-0001',
      subject: 'Medicine I',
      topic: 'Cardio',
      stem: 'A patient presents with elevated heart rate.',
      options_json: '{"a":"A","b":"B","c":"C"}',
      possible_key: 'a',
      explanation: 'Because A.',
      reference: 'Book p.1',
    })
    expect(f.id).toBe('MED1-0001')
    expect(f.answer).toBe(0)
    expect(f.choices.length).toBe(3)
  })
})