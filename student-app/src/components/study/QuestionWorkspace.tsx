'use client'

import { ArrowLeft, ArrowRight, Bookmark, Flag, NotebookPen } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import type { Answer, Progress } from '@/lib/engine'
import type { ModuleState, PublicQuestion } from '@/lib/module-practice'
import type { CatalogItem } from '@/lib/study-insights'
import { hasSubtopics, mainTopicFor, questionSubtopic } from '@/lib/topic-groups'
import { AnswerReview, QuestionNote, type Question } from './Practice'
import { Highlightable } from './Highlightable'
import { SubtopicSelect, TopicResetMenu } from './TopicPractice'
import type { HighlightSpan } from '@/lib/engine'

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
  onNote,
  onHighlight,
  onReset,
  onReport,
  onMedai,
  canMedai = true,
  onRetryReview,
  onBackToTopics,
  onShowResults,
  onFinish,
  catalog,
  moduleTopic,
  onTopic,
  name,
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
  onNote?: (id: string, text: string) => Promise<boolean>
  onHighlight?: (id: string, spans: HighlightSpan[]) => Promise<boolean>
  onReset?: () => void
  onReport?: (id: string) => void
  onMedai: (q: Question) => void
  canMedai?: boolean
  onRetryReview?: () => void
  onBackToTopics?: () => void
  onShowResults?: () => void
  onFinish?: () => void
  catalog?: CatalogItem[]
  moduleTopic?: string
  onTopic?: (topic: string) => void
  name?: string
}) {
  const [pick, setPick] = useState<number | null>(null)
  const [page, setPage] = useState(0)
  const [jump, setJump] = useState('')
  const [ending, setEnding] = useState(false)
  const [pendingTopic, setPendingTopic] = useState(moduleTopic ?? '')
  const expired = timedRemaining === 0
  const reviewing = Boolean(review && attempt && review.answer !== undefined)
  const q = (reviewing ? review : question) as Question | undefined
  const ids = useMemo(() => navIds ?? moduleState?.ids ?? [], [navIds, moduleState?.ids])

  useEffect(() => {
    setPick(null)
  }, [question?.id, index])

  useEffect(() => {
    setPage(Math.floor(index / PAGE))
  }, [index])

  useEffect(() => {
    setPendingTopic(moduleTopic ?? '')
  }, [moduleTopic])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target as HTMLElement | null
      if (target?.closest('textarea, select, [contenteditable="true"]')) return
      if (target instanceof HTMLInputElement && target.type !== 'radio' && target.type !== 'checkbox') return
      if (document.querySelector('dialog[open]')) return
      if (event.key === 'ArrowRight') {
        event.preventDefault()
        if (reviewing || index + 1 < total) onNext()
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        if (index > 0) onPrev()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [index, total, reviewing, onNext, onPrev])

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
        <div className="pb-section-title">
          <p className="pb-eyebrow">{q.subject} / {mainTopicFor(q.subject, q.topic)}</p>
          <div className="pb-question-meta">
            {catalog && onTopic && moduleTopic ? (
              <SubtopicSelect
                subject={q.subject}
                mainTopic={mainTopicFor(q.subject, moduleTopic)}
                value={pendingTopic || moduleTopic}
                catalog={catalog}
                progress={progress}
                onTopic={setPendingTopic}
              />
            ) : questionSubtopic(q.subject, q.topic) ? (
              <p className="pb-subtopic-ref">{questionSubtopic(q.subject, q.topic)}</p>
            ) : null}
            {catalog && onTopic && moduleTopic && hasSubtopics(q.subject, mainTopicFor(q.subject, moduleTopic)) && (
              <button
                type="button"
                className="pb-button-primary"
                disabled={!pendingTopic || pendingTopic === moduleTopic}
                onClick={() => onTopic(pendingTopic)}
              >
                Go to topic
              </button>
            )}
            {onBackToTopics && (
              <button type="button" className="pb-button-ghost" onClick={onBackToTopics}>
                All topics
              </button>
            )}
            {onReset && moduleTopic && (
              <TopicResetMenu topic={moduleTopic} onReset={onReset} />
            )}
          </div>
        </div>
        <div className="pb-section-title">
          <h1>Question {index + 1} of {total}</h1>
        </div>
        {moduleState && (
          <p className="pb-helper">
            {Object.keys(moduleState.latest).filter((id) => moduleState.ids.includes(id)).length} of {total} already attempted in this topic
          </p>
        )}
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
              canMedai,
              name,
              onBookmark: async (id) => {
                onBookmark(id)
                return true
              },
              onNote,
              onHighlight,
              onMedai,
              onReport,
            }}
            next={index + 1 >= total && onShowResults ? onShowResults : onNext}
            last={index + 1 >= total}
            onRetry={onRetryReview}
          />
        ) : (
          <>
            <p className="stem" id="pb-stem"><Highlightable id={q.id} field="stem" text={q.stem} highlights={progress.highlights} onSave={onHighlight} /></p>
            <form className="pb-flow" onSubmit={(e) => e.preventDefault()}>
              <fieldset aria-describedby="pb-stem" disabled={busy || expired}>
                <legend className="sr-only">Choose one answer</legend>
                {q.choices.map((choice, i) => (
                  <label
                    key={i}
                    className="pb-option pb-radio-option"
                    onClick={() => {
                      if (window.getSelection()?.toString()) return
                      if (pick === i && !busy) onAnswer(i)
                    }}
                  >
                    <input
                      type="radio"
                      name="answer"
                      checked={i === pick}
                      onChange={() => {
                        if (window.getSelection()?.toString()) return
                        setPick(i)
                        if (!busy) onAnswer(i)
                      }}
                    />
                    <b aria-hidden="true">{String.fromCharCode(65 + i)}</b>
                    <Highlightable id={q.id} field={`choice-${i}`} text={choice} highlights={progress.highlights} onSave={onHighlight} />
                  </label>
                ))}
              </fieldset>
              <div className="pb-actions">
                <button type="button" className="pb-button-ghost" disabled={busy || expired} onClick={onSkip}>
                  Skip question
                </button>
              </div>
            </form>
          </>
        )}
        {onFinish && expired ? (
          <div className="pb-callout" role="status">
            <p>Time is up. See the results for the answers you submitted.</p>
            <button type="button" className="pb-button-primary" disabled={busy} onClick={onFinish}>View results</button>
          </div>
        ) : onFinish && ending ? (
          <div className="pb-callout pb-flow">
            <p>End this test now? The remaining questions will be counted as unanswered.</p>
            <div className="pb-actions">
              <button type="button" className="pb-button-primary" onClick={onFinish} disabled={busy}>End and see results</button>
              <button type="button" className="pb-button-ghost" onClick={() => setEnding(false)}>Keep studying</button>
            </div>
          </div>
        ) : onFinish ? (
          <button type="button" className="pb-button-ghost pb-end-test" disabled={busy} onClick={() => setEnding(true)}>End test</button>
        ) : null}
        {attempt && !reviewing && timedRemaining == null && (
          <div className="pb-callout pb-flow" role="status">
            <p>Your answer was saved. The explanation could not be loaded yet.</p>
            {onRetryReview && (
              <button type="button" className="pb-button-primary" onClick={onRetryReview}>
                Retry explanation
              </button>
            )}
            <button type="button" className="pb-button-ghost" onClick={index + 1 >= total && onShowResults ? onShowResults : onNext}>
              {index + 1 >= total && onShowResults ? 'See results' : 'Next question'}
            </button>
          </div>
        )}
        <div className="pb-actions pb-question-actions">
          <button type="button" className="pb-button-ghost" disabled={index <= 0} onClick={onPrev}>
            <ArrowLeft aria-hidden="true" /> Previous
          </button>
          {!reviewing && (
            <button type="button" className="pb-button-ghost" onClick={() => onBookmark(q.id)}>
              <Bookmark aria-hidden="true" /> Bookmark
            </button>
          )}
          {!reviewing && onNote && (
            <button type="button" className="pb-button-ghost" onClick={() => document.getElementById(`pb-note-${q.id}`)?.focus()}>
              <NotebookPen aria-hidden="true" /> Note
            </button>
          )}
          {!reviewing && onReport && (
            <button type="button" className="pb-button-ghost" onClick={() => onReport(q.id)}>
              <Flag aria-hidden="true" /> Report issue
            </button>
          )}
          {!reviewing && (
            <button type="button" className="pb-button-ghost" disabled={index + 1 >= total && !onShowResults} onClick={index + 1 >= total && onShowResults ? onShowResults : onNext}>
              {index + 1 >= total && onShowResults ? 'See results' : 'Next'} {index + 1 >= total && onShowResults ? null : <ArrowRight aria-hidden="true" />}
            </button>
          )}
          {onShowResults && !(reviewing && index + 1 >= total) && (
            <button type="button" className="pb-button-primary" onClick={onShowResults}>
              See results
            </button>
          )}
        </div>
        {!reviewing && onNote && (
          <QuestionNote
            q={q}
            hooks={{ busy, progress, onNote }}
          />
        )}
      </article>
      {ids.length > 0 && (
        <nav className="pb-qnav" aria-label="Question navigator">
          <p className="pb-eyebrow">Navigator</p>
          <form
            className="pb-qnav__jump"
            onSubmit={(e) => {
              e.preventDefault()
              const n = Number(jump)
              if (Number.isInteger(n) && n >= 1 && n <= ids.length) {
                onGoto(n - 1)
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
