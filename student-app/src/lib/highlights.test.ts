import { describe, expect, it } from 'vitest'
import { addSpan, renderHighlighted } from './highlights'

describe('question highlighting', () => {
  it('merges overlapping marks and renders the highlighted slice', () => {
    const spans = addSpan([{ field: 'stem', start: 0, end: 4 }], { field: 'stem', start: 3, end: 8 })
    expect(spans).toEqual([{ field: 'stem', start: 0, end: 8 }])
    expect(renderHighlighted('abcdefghij', spans)).toEqual([
      { text: 'abcdefgh', mark: true },
      { text: 'ij', mark: false },
    ])
  })
})
