'use client'

import type { ReactNode } from 'react'
import { inlineRuns, parseContent } from '@/lib/rich-content'
import { ZoomableImage } from './ZoomableImage'

export function InlineText({ text }: { text: string }) {
  return <>{inlineRuns(text).map((run, i) => run.bold ? <strong key={i} className="pb-rich-bold">{run.text}</strong> : <span key={i}>{run.text}</span>)}</>
}

export function RichContent({ source, renderText }: { source: string; renderText?: (text: string, index: number) => ReactNode }) {
  return (
    <div className="pb-rich">
      {parseContent(source).map((block, i) => {
        if (block.type === 'text') return <p key={i} className="pb-rich__text">{renderText ? renderText(block.text, i) : <InlineText text={block.text} />}</p>
        if (block.type === 'image') return (
          <figure key={i} className="pb-rich__figure">
            <ZoomableImage className="pb-rich__image" src={block.src} alt={block.alt} />
            {block.alt !== 'Explanation picture' && block.alt !== 'Question picture' && <figcaption className="pb-helper">{block.alt}</figcaption>}
          </figure>
        )
        return (
          <div key={i} className="pb-rich__table" tabIndex={0} role="region" aria-label="Table">
            <table>
              <thead><tr>{block.header.map((cell, c) => <th key={c} scope="col"><InlineText text={cell} /></th>)}</tr></thead>
              <tbody>{block.rows.map((row, r) => <tr key={r}>{row.map((cell, c) => <td key={c}><InlineText text={cell} /></td>)}</tr>)}</tbody>
            </table>
          </div>
        )
      })}
    </div>
  )
}
