'use client'

import { useEffect, useState } from 'react'
import type { HighlightSpan } from '@/lib/engine'
import { Highlightable } from './Highlightable'

export function useStruckChoices(questionId?: string) {
  const [struck, setStruck] = useState<number[]>([])
  useEffect(() => {
    setStruck([])
  }, [questionId])
  const toggle = (index: number) => {
    setStruck((current) => (current.includes(index) ? current.filter((item) => item !== index) : [...current, index]))
  }
  return { struck, toggle }
}

export function AnswerChoices({
  questionId,
  choices,
  pick,
  struck,
  disabled,
  highlights,
  onPick,
  onToggleStrike,
  onHighlight,
}: {
  questionId: string
  choices: string[]
  pick: number | null
  struck: number[]
  disabled?: boolean
  highlights?: Record<string, HighlightSpan[]>
  onPick: (index: number) => void
  onToggleStrike: (index: number) => void
  onHighlight?: (id: string, spans: HighlightSpan[]) => Promise<boolean>
}) {
  return (
    <fieldset aria-describedby="pb-stem" disabled={disabled}>
      <legend className="sr-only">Choose one answer</legend>
      <p className="pb-helper">Tap a letter to cross out a choice you have ruled out. Tap it again to restore it.</p>
      {choices.map((choice, i) => {
        const crossed = struck.includes(i)
        const letter = String.fromCharCode(65 + i)
        return (
          <label
            key={i}
            className={`pb-option pb-radio-option${crossed ? ' is-struck' : ''}`}
            onClick={(event) => {
              if (window.getSelection()?.toString()) event.preventDefault()
            }}
            onContextMenu={(event) => {
              event.preventDefault()
              if (!disabled) onToggleStrike(i)
            }}
          >
            <input
              type="radio"
              name="answer"
              checked={i === pick}
              disabled={crossed || disabled}
              onChange={() => {
                if (window.getSelection()?.toString() || crossed || disabled) return
                onPick(i)
              }}
            />
            <button
              type="button"
              className="pb-option-strike"
              aria-pressed={crossed}
              aria-label={crossed ? `Restore option ${letter}` : `Cross out option ${letter}`}
              disabled={disabled}
              onClick={(event) => {
                event.preventDefault()
                event.stopPropagation()
                onToggleStrike(i)
              }}
            >
              {letter}
            </button>
            <Highlightable id={questionId} field={`choice-${i}`} text={choice} highlights={highlights} onSave={onHighlight} />
          </label>
        )
      })}
    </fieldset>
  )
}
