'use client'

import { Highlighter } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { HighlightSpan } from '@/lib/engine'
import { inlineRuns } from '@/lib/rich-content'
import { addSpan, clearField, renderHighlighted, spansFor } from '@/lib/highlights'

export function Highlightable({
  id,
  field,
  text,
  className,
  highlights,
  onSave,
}: {
  id: string
  field: string
  text: string
  className?: string
  highlights?: Record<string, HighlightSpan[]>
  onSave?: (id: string, spans: HighlightSpan[]) => Promise<boolean> | boolean
}) {
  const root = useRef<HTMLSpanElement>(null)
  const [toolbar, setToolbar] = useState<{ x: number; y: number; start: number; end: number } | null>(null)
  const spans = spansFor(highlights, id, field)
  const runs = inlineRuns(text)
  let offset = 0
  const parts = runs.flatMap((run) => {
    const from = offset
    offset += run.text.length
    const local = spans
      .filter((span) => span.end > from && span.start < offset)
      .map((span) => ({ ...span, start: Math.max(0, span.start - from), end: span.end - from }))
    return renderHighlighted(run.text, local).map((part) => ({ ...part, bold: run.bold }))
  })

  useEffect(() => {
    function hide(event: MouseEvent) {
      if ((event.target as HTMLElement | null)?.closest('.pb-highlight-bar')) return
      setToolbar(null)
    }
    window.addEventListener('mousedown', hide)
    return () => window.removeEventListener('mousedown', hide)
  }, [])

  function captureSelection() {
    const selection = window.getSelection()
    if (!selection || selection.isCollapsed || !root.current) {
      setToolbar(null)
      return
    }
    if (!root.current.contains(selection.anchorNode) || !root.current.contains(selection.focusNode)) {
      setToolbar(null)
      return
    }
    const range = selection.getRangeAt(0)
    const pre = range.cloneRange()
    pre.selectNodeContents(root.current)
    pre.setEnd(range.startContainer, range.startOffset)
    const start = pre.toString().length
    const end = start + range.toString().length
    if (end <= start) {
      setToolbar(null)
      return
    }
    const rect = range.getBoundingClientRect()
    setToolbar({
      x: Math.min(window.innerWidth - 160, Math.max(8, rect.left)),
      y: Math.max(8, rect.top - 44),
      start,
      end,
    })
  }

  async function save(next: HighlightSpan[]) {
    setToolbar(null)
    window.getSelection()?.removeAllRanges()
    await onSave?.(id, next)
  }

  return (
    <span
      ref={root}
      className={`pb-highlightable${className ? ` ${className}` : ''}`}
      onMouseUp={captureSelection}
      onTouchEnd={() => window.setTimeout(captureSelection, 0)}
    >
      {parts.map((part, index) =>
        part.mark ? <mark key={index}>{part.bold ? <strong className="pb-rich-bold">{part.text}</strong> : part.text}</mark>
          : part.bold ? <strong key={index} className="pb-rich-bold">{part.text}</strong> : <span key={index}>{part.text}</span>,
      )}
      {toolbar && onSave && (
        <span className="pb-highlight-bar" style={{ left: toolbar.x, top: toolbar.y, position: 'fixed' }} role="toolbar" aria-label="Highlight selected text">
          <button
            type="button"
            className="pb-button-ghost"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() =>
              void save(
                addSpan(highlights?.[id] ?? [], { field, start: toolbar.start, end: toolbar.end }),
              )
            }
          >
            <Highlighter aria-hidden="true" /> Highlight
          </button>
          <button
            type="button"
            className="pb-button-ghost"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => void save(clearField(highlights?.[id] ?? [], field))}
          >
            Clear
          </button>
        </span>
      )}
    </span>
  )
}
