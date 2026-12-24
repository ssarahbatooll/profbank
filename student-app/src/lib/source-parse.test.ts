import {
  choicesFromOptions,
  answerIndexFromKey,
  parseSourceRecord,
  sourceToItemFields,
  studySubjectFromSource,
} from './source-parse'
import { describe, expect, it } from 'vitest'

describe('source-parse', () => {
  it('maps options and key', () => {
    const choices = choicesFromOptions({ a: 'One', b: 'Two', c: 'Three' })
    expect(choices).toEqual(['One', 'Two', 'Three'])
    expect(answerIndexFromKey('b', 3)).toBe(1)
    expect(answerIndexFromKey('z', 3)).toBe(null)
    expect(answerIndexFromKey('', 3)).toBe(null)
  })

  it('quarantines bad answer keys instead of defaulting to A', () => {
    const bad = parseSourceRecord({
      source_id: 'X-1',
      stem: 'Question?',
      options_json: '{"a":"A","b":"B","c":"C"}',
      possible_key: 'd',
    })
    expect(bad.ok).toBe(false)
    if (!bad.ok) expect(bad.issues).toContain('invalid_answer_key')
  })

  it('maps book to study subject', () => {
    expect(studySubjectFromSource({ book: 'Medicine-II', subject: 'Medicine' })).toBe('Medicine II')
    expect(studySubjectFromSource({ book: 'Gynecology', subject: 'Gynecology' })).toBe('Gynaecology')
  })

  it('builds item fields', () => {
    const f = sourceToItemFields({
      source_id: 'MED1-0001',
      book: 'Medicine-I',
      subject: 'Medicine',
      topic: 'Cardio',
      stem: 'A patient presents with elevated heart rate.',
      options_json: '{"a":"A","b":"B","c":"C"}',
      possible_key: 'a',
      explanation: 'Because A.',
      reference: 'Book p.1',
    })
    expect(f.id).toBe('MED1-0001')
    expect(f.subject).toBe('Medicine I')
    expect(f.answer).toBe(0)
    expect(f.choices.length).toBe(3)
  })
})