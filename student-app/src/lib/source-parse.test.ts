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

  it('treats needs_review as an editorial flag, not clinician approval', () => {
    const flagged = parseSourceRecord({
      source_id: 'X-3',
      stem: 'Question?',
      options_json: '{"a":"A","b":"B","c":"C"}',
      possible_key: 'b',
      explanation: 'Because B.',
      needs_review: 'yes',
    })
    expect(flagged.ok).toBe(false)
    if (!flagged.ok) expect(flagged.issues).toContain('flagged_needs_review')
  })

  it('does not invent an explanation or default a missing key to A', () => {
    const missing = parseSourceRecord({
      source_id: 'X-2',
      stem: 'Question?',
      options_json: '{"a":"A","b":"B","c":"C"}',
      possible_key: '',
      explanation: '',
    })
    expect(missing.ok).toBe(false)
    if (!missing.ok) {
      expect(missing.issues).toContain('invalid_answer_key')
      expect(missing.issues).toContain('missing_explanation')
    }
  })
})