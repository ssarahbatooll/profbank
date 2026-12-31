import { describe, expect, it } from 'vitest'
import { hasBlocks, hasRichContent, imageMarkdown, inlineRuns, insertBlock, parseContent, plainText, tableMarkdown, toggleBold } from './rich-content'

const name = '1767000000000-123e4567-e89b-12d3-a456-426614174000.png'

describe('rich content', () => {
  it('leaves ordinary clinical text alone', () => {
    const text = 'Hb < 7 g/dL * 2\nNext line'
    expect(hasRichContent(text)).toBe(false)
    expect(plainText(text)).toBe(text)
  })

  it('reads bold text', () => {
    expect(inlineRuns('Which is **NOT** true?')).toEqual([
      { text: 'Which is ', bold: false }, { text: 'NOT', bold: true }, { text: ' true?', bold: false },
    ])
  })

  it('round-trips tables and pictures', () => {
    const grid = [['Drug', 'Dose'], ['A|B', '5 mg']]
    const source = insertBlock(insertBlock('**Key** point.', 14, tableMarkdown(grid)), 999, imageMarkdown('ECG', name))
    expect(parseContent(source)).toEqual([
      { type: 'text', text: '**Key** point.' },
      { type: 'table', header: grid[0], rows: [grid[1]] },
      { type: 'image', alt: 'ECG', src: `/api/explanation-image?name=${name}` },
    ])
    expect(plainText(source)).toBe('Key point.')
  })

  it('ignores outside pictures', () => {
    expect(hasRichContent('![x](https://example.com/a.png)')).toBe(false)
  })

  it('keeps a picture on the question stem', () => {
    const source = insertBlock('Look at this ECG.', 17, imageMarkdown('', name))
    expect(hasBlocks(source)).toBe(true)
    expect(parseContent(source)).toEqual([
      { type: 'text', text: 'Look at this ECG.' },
      { type: 'image', alt: 'Question picture', src: `/api/explanation-image?name=${name}` },
    ])
    expect(plainText(source)).toBe('Look at this ECG.')
  })

  it('toggles bold around a selection', () => {
    const on = toggleBold('a NOT b', 2, 6)
    expect(on.value).toBe('a **NOT** b')
    expect(toggleBold(on.value, 4, 7).value).toBe('a NOT b')
  })
})
