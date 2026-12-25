import { describe, expect, it } from 'vitest'
import { historyForModel, turnsFromMessages } from './history'

describe('Dr Cat chat history', () => {
  it('pairs saved messages into private conversation turns', () => {
    expect(
      turnsFromMessages([
        { role: 'user', content: 'Why is B wrong?' },
        { role: 'assistant', content: 'B misses the oxygen clue.' },
        { role: 'user', content: 'What should I revise?' },
        { role: 'assistant', content: 'Revise asthma severity.' },
      ]),
    ).toEqual([
      { prompt: 'Why is B wrong?', reply: 'B misses the oxygen clue.' },
      { prompt: 'What should I revise?', reply: 'Revise asthma severity.' },
    ])
  })

  it('keeps only the latest turns for the model', () => {
    const messages = Array.from({ length: 16 }, (_, i) => ({
      role: i % 2 === 0 ? 'user' : 'assistant',
      content: `turn ${i}`,
    }))
    expect(historyForModel(messages)).toHaveLength(12)
    expect(historyForModel(messages)[0]?.content).toBe('turn 4')
  })
})
