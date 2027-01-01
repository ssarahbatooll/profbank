import { describe, expect, it } from 'vitest'
import { pickNextNumericQuestionId } from './admin-question-id'
import { bankTopicForSelection, selectionValid } from './admin-topics'
import { parseQuestionDraft } from './admin-question-draft'

describe('admin question helpers', () => {
  it('picks the next numeric id', () => {
    expect(pickNextNumericQuestionId('MED1', ['MED1-0003', 'MED1-N015', 'MED1-0010'])).toBe('MED1-0011')
  })

  it('validates module topic selection', () => {
    expect(selectionValid('Medicine I', 'Pulmonology', 'Obstructive Lung Diseases')).toBe(true)
    expect(selectionValid('Medicine I', 'Pulmonology', '')).toBe(false)
    expect(selectionValid('Medicine I', 'Dermatology', '')).toBe(true)
    expect(bankTopicForSelection('Medicine I', 'Dermatology', '')).toBe('Dermatology')
    expect(bankTopicForSelection('Medicine I', 'Pulmonology', 'Lung Cancer')).toBe('Lung Cancer')
  })

  it('parses a dr cat draft', () => {
    const draft = parseQuestionDraft(`{"stem":"A 40-year-old with asthma…","choices":["A","B","C","D"],"answer":2,"why":"Because…","ref":"Davidson p.1"}`)
    expect(draft?.answer).toBe(2)
    expect(draft?.choices).toHaveLength(4)
  })
})