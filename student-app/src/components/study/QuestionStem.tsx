'use client'

import type { HighlightSpan } from '@/lib/engine'
import { hasBlocks } from '@/lib/rich-content'
import { Highlightable } from './Highlightable'
import { RichContent } from './RichContent'

export function QuestionStem({
  id,
  text,
  highlights,
  onSave,
  as = 'p',
}: {
  id: string
  text: string
  highlights?: Record<string, HighlightSpan[]>
  onSave?: (id: string, spans: HighlightSpan[]) => Promise<boolean> | boolean
  as?: 'p' | 'div'
}) {
  if (hasBlocks(text)) {
    return (
      <div className="stem" id="pb-stem">
        <RichContent
          source={text}
          renderText={(chunk, index) => (
            <Highlightable id={id} field={`stem-${index}`} text={chunk} highlights={highlights} onSave={onSave} />
          )}
        />
      </div>
    )
  }
  const Tag = as
  return (
    <Tag className="stem" id="pb-stem">
      <Highlightable id={id} field="stem" text={text} highlights={highlights} onSave={onSave} />
    </Tag>
  )
}
