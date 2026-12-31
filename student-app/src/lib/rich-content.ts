export const COMMUNITY_POST_LIMIT = 20000
export const EXPLANATION_IMAGE_PREFIX = '/api/explanation-image?name='
export const EXPLANATION_IMAGE_NAME = /^[0-9]{10,16}-[a-f0-9-]{36}\.(png|jpg|webp|gif)$/

export type InlineRun = { text: string; bold: boolean }
export type ContentBlock =
  | { type: 'text'; text: string }
  | { type: 'table'; header: string[]; rows: string[][] }
  | { type: 'image'; alt: string; src: string }

const BOLD = /\*\*([^\s*](?:[^\n]*?[^\s*])?)\*\*/g
const IMAGE = /^!\[([^\]\n]*)\]\((\/api\/explanation-image\?name=([^)\s]+))\)$/

export function inlineRuns(text: string): InlineRun[] {
  const runs: InlineRun[] = []
  let last = 0
  for (const match of text.matchAll(BOLD)) {
    const at = match.index ?? 0
    if (at > last) runs.push({ text: text.slice(last, at), bold: false })
    runs.push({ text: match[1], bold: true })
    last = at + match[0].length
  }
  if (last < text.length || !runs.length) runs.push({ text: text.slice(last), bold: false })
  return runs
}

export function plainInline(text: string) {
  return inlineRuns(text).map((run) => run.text).join('')
}

function cells(line: string) {
  return line.trim().replace(/^\|/, '').replace(/(?<!\\)\|$/, '').split(/(?<!\\)\|/).map((cell) => cell.trim().replace(/\\\|/g, '|'))
}

const isRow = (line?: string) => !!line && line.trim().startsWith('|') && line.trim().length > 1
const isDivider = (line?: string) => isRow(line) && cells(line!).every((cell) => /^:?-{3,}:?$/.test(cell))

export function parseContent(source: string): ContentBlock[] {
  const lines = source.replace(/\r\n/g, '\n').split('\n')
  const blocks: ContentBlock[] = []
  let buffer: string[] = []
  const flush = () => {
    const text = buffer.join('\n').trim()
    if (text) blocks.push({ type: 'text', text })
    buffer = []
  }
  for (let i = 0; i < lines.length; i++) {
    const image = lines[i].trim().match(IMAGE)
    if (image && EXPLANATION_IMAGE_NAME.test(image[3])) {
      flush()
      blocks.push({ type: 'image', alt: image[1] || 'Explanation picture', src: image[2] })
    } else if (isRow(lines[i]) && isDivider(lines[i + 1])) {
      flush()
      const header = cells(lines[i])
      const rows: string[][] = []
      i += 2
      while (isRow(lines[i])) {
        const row = cells(lines[i])
        rows.push(header.map((_, col) => row[col] ?? ''))
        i++
      }
      i--
      blocks.push({ type: 'table', header, rows })
    } else buffer.push(lines[i])
  }
  flush()
  return blocks
}

export function hasRichContent(source: string) {
  return parseContent(source).some((block) => block.type !== 'text' || inlineRuns(block.text).some((run) => run.bold))
}

/** Readable text without formatting markers, tables, or pictures. */
export function plainText(source: string) {
  if (!source.includes('**') && !hasRichContent(source)) return source
  return parseContent(source).flatMap((block) => (block.type === 'text' ? [plainInline(block.text)] : [])).join('\n\n')
}

export function hasBlocks(source: string) {
  return parseContent(source).some((block) => block.type !== 'text')
}

export function tableMarkdown(grid: string[][]) {
  const line = (row: string[]) => `| ${row.map((cell) => cell.replace(/\s*\n\s*/g, ' ').replace(/\|/g, '\\|').trim()).join(' | ')} |`
  const [header, ...rows] = grid
  return [line(header), `| ${header.map(() => '---').join(' | ')} |`, ...rows.map(line)].join('\n')
}

export function imageMarkdown(alt: string, name: string) {
  return `![${alt.replace(/[[\]\n]/g, ' ').trim() || 'Question picture'}](${EXPLANATION_IMAGE_PREFIX}${name})`
}

export function toggleBold(value: string, start: number, end: number) {
  const selected = value.slice(start, end)
  if (value.slice(start - 2, start) === '**' && value.slice(end, end + 2) === '**') {
    return { value: value.slice(0, start - 2) + selected + value.slice(end + 2), start: start - 2, end: end - 2 }
  }
  if (selected.length > 4 && selected.startsWith('**') && selected.endsWith('**')) {
    return { value: value.slice(0, start) + selected.slice(2, -2) + value.slice(end), start, end: end - 4 }
  }
  if (!selected.trim()) {
    const placeholder = 'bold text'
    return { value: `${value.slice(0, start)}**${placeholder}**${value.slice(end)}`, start: start + 2, end: start + 2 + placeholder.length }
  }
  const wrapped = selected.replace(/\S(?:.*\S)?/g, (line) => `**${line.replace(/\*\*/g, '')}**`)
  return { value: value.slice(0, start) + wrapped + value.slice(end), start, end: start + wrapped.length }
}

export function insertBlock(value: string, at: number, block: string) {
  const before = value.slice(0, at).trimEnd()
  const after = value.slice(at).trimStart()
  return [before, block, after].filter(Boolean).join('\n\n')
}
