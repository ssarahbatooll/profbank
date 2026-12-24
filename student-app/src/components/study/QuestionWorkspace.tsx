'use client'

import { ArrowLeft, ArrowRight, Bookmark, Flag, List } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import type { Answer, Progress } from '@/lib/engine'
import type { ModuleState, PublicQuestion } from '@/lib/module-practice'
import { AnswerReview, type Question } from './Practice'

type Status = 'correct' | 'incorrect' | 'skipped' | 'unattempted'
const PAGE = 50

export function QuestionWorkspace({
  question,
  review,
  attempt,
  index,
  total,
  moduleState,
  navIds,
  progress,
  busy,
  saveState,
  timedRemaining,
  onAnswer,
  onSkip,
  onPrev,
  onNext,
  onGoto,
  onBookmark,
  onReport,
  onMedai,
  onRetryReview,
}: {
  question?: PublicQuestion | null
  review?: Question | null
  attempt?: Answer | null
  index: number
  total: number
  moduleState?: ModuleState | null
  navIds?: string[]
  progress: Progress
  busy: boolean
  saveState: string
  timedRemaining?: number | null
  onAnswer: (pick: number) => void
  onSkip: () => void
  onPrev: () => void
  onNext: () => void
  onGoto: (index: number) => void
  onBookmark: (id: string) => void
  onReport?: (id: string) => void
  onMedai: (q: Question) => void
  onRetryReview?: () => void
}) {
  const [pick, setPick] = useState<number | null>(null)
  const [navOpen, setNavOpen] = useState(false)
  const [page, setPage] = useState(0)
  const [jump, setJump] = useState('')
  const reviewing = Boolean(review && attempt && review.answer !== undefined)
  const q = (reviewing ? review : question) as Question | undefined
  const ids = useMemo(() => navIds ?? moduleState?.ids ?? [], [navIds, moduleState?.ids])

  useEffect(() => {
    setPick(null)
  }, [question?.id, index])

  useEffect(() => {
    setPage(Math.floor(index / PAGE))
  }, [index])

  const statuses = useMemo(() => {
    const map = new Map<string, Status>()
    if (moduleState) {
      for (const id of moduleState.ids) {
        const latest = moduleState.latest[id]
        if (!latest) map.set(id, 'unattempted')
        else if (latest.skipped) map.set(id, 'skipped')
        else map.set(id, latest.ok ? 'correct' : 'incorrect')
      }
      return map
    }
    const latest = new Map<string, Answer>()
    for (const test of progress.tests) {
      for (const answer of test.answers) latest.set(answer.id, answer)
    }
    for (const id of ids) {
      const answer = latest.get(id)
      if (!answer) map.set(id, 'unattempted')
      else if (answer.pick < 0) map.set(id, 'skipped')
      else map.set(id, answer.ok ? 'correct' : 'incorrect')
    }
    return map
  }, [moduleState, progress.tests, ids])

  if (!q) {
    return (
      <section className="pb-panel pb-flow">
        <h1>Question {index + 1} of {total}</h1>
        <p>This question is no longer in the published bank. Your saved answers and scores are unchanged.</p>
        {onRetryReview && (
          <button type="button" className="pb-button-primary" onClick={onRetryReview}>
            Retry
          </button>
        )}
        <button type="button" className="pb-button-ghost" onClick={onPrev}>
          Previous question
        </button>
        <button type="button" className="pb-button-primary" onClick={onNext}>
          Continue to next question
        </button>
      </section>
    )
  }

  const pageCount = Math.max(1, Math.ceil(ids.length / PAGE))
  const pageIds = ids.slice(page * PAGE, page * PAGE + PAGE)

  return (
    <div className="pb-question-layout">
      <article className="pb-panel pb-quiz pb-flow">
        <p className="pb-eyebrow">{q.subject} / {q.topic}</p>
        <div className="pb-section-title">
          <h1>Question {index + 1} of {total}</h1>
          <button type="button" className="pb-button-ghost" onClick={() => setNavOpen((v) => !v)}>
            <List aria-hidden="true" /> Questions
          </button>
        </div>
        {saveState !== 'idle' && <p className="pb-helper" aria-live="polite">{saveState}</p>}
        {timedRemaining != null && (
          <p className="pb-badge" role="timer">Time remaining {Math.floor(timedRemaining / 60)}:{String(timedRemaining % 60).padStart(2, '0')}</p>
        )}
        {reviewing && attempt ? (
          <AnswerReview
            q={review ?? undefined}
            answer={attempt}
            hooks={{
              busy,
              progress,
              canBookmark: true,
              onBookmark: async (id) => {
                onBookmark(id)
                return true
              },
              onMedai,
              onReport,
            }}
            next={onNext}
            last={index + 1 >= total}
            onRetry={onRetryReview}
          />
        ) : (
          <>
            <p className="stem" id="pb-stem">{q.stem}</p>
            <form
              className="pb-flow"
              onSubmit={(e) => {
                e.preventDefault()
                if (pick !== null && !busy) onAnswer(pick)
              }}
            >
              <fieldset aria-describedby="pb-stem" disabled={busy}>
                <legend className="sr-only">Choose one answer</legend>
                {q.choices.map((choice, i) => (
                  <label key={i} className="pb-option pb-radio-option">
                    <input type="radio" name="answer" checked={i === pick} onChange={() => setPick(i)} />
                    <b aria-hidden="true">{String.fromCharCode(65 + i)}</b>
                    <span>{choice}</span>
                  </label>
                ))}
              </fieldset>
              <div className="pb-actions pb-end">
                <button type="button" className="pb-button-ghost" disabled={busy} onClick={onSkip}>
                  Skip question
                </button>
                <button className="pb-button-primary" disabled={busy || pick === null}>
                  {busy ? 'Submitting…' : 'Submit answer'} <ArrowRight aria-hidden="true" />
                </button>
              </div>
            </form>
          </>
        )}
        {attempt && !reviewing && timedRemaining == null && (
          <div className="pb-callout pb-flow" role="status">
            <p>Your answer was saved. The explanation could not be loaded yet.</p>
            {onRetryReview && (
              <button type="button" className="pb-button-primary" onClick={onRetryReview}>
                Retry explanation
              </button>
            )}
            <button type="button" className="pb-button-ghost" onClick={onNext}>
              Next question
            </button>
          </div>
        )}
        <div className="pb-actions">
          <button type="button" className="pb-button-ghost" disabled={index <= 0} onClick={onPrev}>
            <ArrowLeft aria-hidden="true" /> Previous
          </button>
          {!reviewing && (
            <button type="button" className="pb-button-ghost" onClick={() => onBookmark(q.id)}>
              <Bookmark aria-hidden="true" /> Bookmark
            </button>
          )}
          {!reviewing && onReport && (
            <button type="button" className="pb-button-ghost" onClick={() => onReport(q.id)}>
              <Flag aria-hidden="true" /> Report issue
            </button>
          )}
          {!reviewing && (
            <button type="button" className="pb-button-ghost" disabled={index + 1 >= total} onClick={onNext}>
              Next <ArrowRight aria-hidden="true" />
            </button>
          )}
        </div>
      </article>
      {ids.length > 0 && (
        <nav className={`pb-qnav ${navOpen ? 'is-open' : ''}`} aria-label="Question navigator">
          <p className="pb-eyebrow">Navigator</p>
          <form
            className="pb-qnav__jump"
            onSubmit={(e) => {
              e.preventDefault()
              const n = Number(jump)
              if (Number.isInteger(n) && n >= 1 && n <= ids.length) {
                onGoto(n - 1)
                setNavOpen(false)
              }
            }}
          >
            <label>
              Jump to
              <input
                className="pb-input"
                inputMode="numeric"
                value={jump}
                onChange={(e) => setJump(e.target.value)}
                aria-label="Question number"
              />
            </label>
            <button type="submit" className="pb-button-ghost">Go</button>
          </form>
          <div className="pb-qnav__grid">
            {pageIds.map((id, i) => {
              const absolute = page * PAGE + i
              const status = statuses.get(id) ?? 'unattempted'
              const marked = progress.flags.includes(id)
              return (
                <button
                  key={id}
                  type="button"
                  className={`pb-qnav__item is-${status}${absolute === index ? ' is-current' : ''}${marked ? ' is-bookmarked' : ''}`}
                  aria-current={absolute === index ? 'true' : undefined}
                  aria-label={`Question ${absolute + 1}, ${status}${marked ? ', bookmarked' : ''}`}
                  onClick={() => {
                    onGoto(absolute)
                    setNavOpen(false)
                  }}
                >
                  <span>{absolute + 1}</span>
                  <small>{status === 'unattempted' ? '·' : status === 'correct' ? '✓' : status === 'incorrect' ? '×' : '–'}{marked ? ' ★' : ''}</small>
                </button>
              )
            })}
          </div>
          {pageCount > 1 && (
            <div className="pb-actions">
              <button type="button" className="pb-button-ghost" disabled={page <= 0} onClick={() => setPage((p) => p - 1)}>
                Previous 50
              </button>
              <span className="pb-helper">{page + 1} / {pageCount}</span>
              <button type="button" className="pb-button-ghost" disabled={page + 1 >= pageCount} onClick={() => setPage((p) => p + 1)}>
                Next 50
              </button>
            </div>
          )}
        </nav>
      )}
    </div>
  )
}
