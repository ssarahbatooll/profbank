'use client'

import { ArrowRight, Bookmark, Check, CircleCheck, CircleX, Clock, Flag, HelpCircle, NotebookPen, Sparkles, Trophy } from 'lucide-react'
import Image from 'next/image'
import { useEffect, useState } from 'react'
import { testSize, type Answer, type Progress, type Test } from '@/lib/engine'
import { comparableImprovement, drCatReaffirmation, scoreOf, SUBSTANTIVE_TEST, type CatalogItem } from '@/lib/study-insights'
import { moduleScore, PRACTICE_MODULES, type ModuleState } from '@/lib/module-practice'
import {
  dailyStudyProgress,
  drCatMistakeRecap,
  previousTopicComparison,
  questionTimings,
  testTimings,
  weakAreas,
} from '@/lib/results-insights'
import { groupsForSubject, mainTopicFor, questionSubtopic } from '@/lib/topic-groups'
import { EmptyState, PageIntro, ScoreRing } from './StudyDesign'
import { Highlightable } from './Highlightable'
import { RichContent } from './RichContent'
import { hasRichContent, plainInline } from '@/lib/rich-content'
import { AnswerChoices, useStruckChoices } from './AnswerChoices'
import type { HighlightSpan } from '@/lib/engine'

export type Question = CatalogItem & { stem: string; choices: string[]; answer?: number; why?: string; ref?: string }
export type PracticeFilters = { subject?: string; pool?: string }
type Hooks = {
  busy: boolean
  progress: Progress
  onBookmark: (id: string) => Promise<boolean>
  onMedai: (q: Question) => void
  onReport?: (id: string) => void
  onNote?: (id: string, value: string) => Promise<boolean>
  onHighlight?: (id: string, spans: HighlightSpan[]) => Promise<boolean>
  canBookmark: boolean
  canMedai?: boolean
  name?: string
}

function poolMatch(
  item: CatalogItem,
  pool: string,
  progress: Progress,
  past: Map<string, boolean>,
  skipped: Set<string>,
) {
  if (pool === 'Unused' || pool === 'Unattempted') return !past.has(item.id)
  if (pool === 'Incorrect') return past.get(item.id) === false && !skipped.has(item.id)
  if (pool === 'Skipped') return skipped.has(item.id)
  if (pool === 'Marked') return progress.flags.includes(item.id)
  if (pool === 'Attempted') return past.has(item.id)
  return true
}

export function PracticeSetup({ catalog, filters, progress, timed, max, busy, onStart }: {
  catalog: CatalogItem[]; filters: PracticeFilters; progress: Progress; timed: boolean; max: number; busy: boolean;
  onStart: (data: Record<string, unknown>) => void;
}) {
  const [build, setBuild] = useState<'books' | 'topics'>(filters.subject ? 'topics' : 'books')
  const [book, setBook] = useState(filters.subject || PRACTICE_MODULES[0])
  const [pool, setPool] = useState(filters.pool ?? 'All')
  const [mode, setMode] = useState('Tutor')
  const [bookCounts, setBookCounts] = useState<Record<string, string>>({})
  const [topicCounts, setTopicCounts] = useState<Record<string, string>>({})
  const past = new Map<string, boolean>()
  const skipped = new Set<string>()
  for (const test of [...progress.tests].sort((a, b) => a.started - b.started)) {
    for (const a of test.answers) {
      past.set(a.id, a.ok)
      if (a.pick < 0) skipped.add(a.id)
      else skipped.delete(a.id)
    }
  }
  for (const state of Object.values(progress.modules ?? {})) {
    for (const [id, status] of Object.entries(state.latest)) {
      past.set(id, status.ok)
      if (status.skipped) skipped.add(id)
      else skipped.delete(id)
    }
  }
  const matching = catalog.filter((item) => poolMatch(item, pool, progress, past, skipped))
  const bookAvailable = (subject: string) => matching.filter((item) => item.subject === subject).length
  const topicAvailable = (subject: string, topic: string) =>
    matching.filter((item) => item.subject === subject && mainTopicFor(item.subject, item.topic) === topic).length
  const requestedBooks = Object.fromEntries(
    PRACTICE_MODULES.map((subject) => [subject, Math.max(0, Math.min(bookAvailable(subject), Number(bookCounts[subject]) || 0))]),
  )
  const mainTopics = groupsForSubject(book).map((group) => group.topic)
  const requestedTopics = Object.fromEntries(
    mainTopics.map((topic) => [topic, Math.max(0, Math.min(topicAvailable(book, topic), Number(topicCounts[topic]) || 0))]),
  )
  const total = build === 'books'
    ? Object.values(requestedBooks).reduce((sum, n) => sum + n, 0)
    : Object.values(requestedTopics).reduce((sum, n) => sum + n, 0)
  const allowed = Math.min(total, max, 200)
  return <>
    <PageIntro label="Practice" title="Create test" description="Choose how many questions to take from each book, or from each main topic in one book." />
    <form className="pb-panel pb-flow pb-setup" onSubmit={(e) => {
      e.preventDefault()
      if (!busy && allowed) onStart({
        subjects: build === 'books' ? PRACTICE_MODULES.filter((subject) => requestedBooks[subject] > 0) : [book],
        subject: build === 'topics' ? book : '',
        bookCounts: build === 'books' ? Object.fromEntries(Object.entries(requestedBooks).filter(([, n]) => n > 0)) : undefined,
        topicCounts: build === 'topics' ? Object.fromEntries(Object.entries(requestedTopics).filter(([, n]) => n > 0)) : undefined,
        pool,
        timed: mode === 'Timed',
        count: allowed,
      })
    }}>
      <fieldset><legend>Study mode</legend>
        <div className="pb-mode-grid">
          {[['Tutor', 'Read feedback after each question.'], ...(timed ? [['Timed', 'Review explanations at the end.']] : [])].map(([value, hint]) =>
            <label key={value} className="pb-mode-option"><input type="radio" name="mode" value={value} checked={mode === value} onChange={() => setMode(value)} /><span><strong>{value}</strong><small>{hint}</small></span></label>)}
        </div>
      </fieldset>
      <fieldset>
        <legend>Build the test from</legend>
        <div className="pb-mode-grid">
          <label className="pb-mode-option"><input type="radio" name="build" checked={build === 'books'} onChange={() => setBuild('books')} /><span><strong>Each book</strong><small>Set how many questions to take from Medicine I, Surgery II, and the other books.</small></span></label>
          <label className="pb-mode-option"><input type="radio" name="build" checked={build === 'topics'} onChange={() => setBuild('topics')} /><span><strong>One book</strong><small>Pick one book, then set how many questions to take from each main topic.</small></span></label>
        </div>
      </fieldset>
      <label>Question pool<select className="pb-select" value={pool} onChange={(e) => setPool(e.target.value)}>
        <option value="All">All questions</option><option value="Unused">Unattempted questions</option><option value="Incorrect">Incorrect questions</option><option value="Skipped">Skipped questions</option><option value="Marked">Bookmarked</option><option value="Attempted">Previously attempted</option>
      </select></label>
      {build === 'books' ? (
        <div className="pb-count-grid">
          {PRACTICE_MODULES.map((subject) => (
            <label key={subject} className="pb-count-row">
              <span>{subject}<small>{bookAvailable(subject)} available</small></span>
              <input
                className="pb-input"
                type="number"
                min={0}
                max={bookAvailable(subject)}
                inputMode="numeric"
                value={bookCounts[subject] ?? ''}
                placeholder="0"
                onChange={(e) => setBookCounts((current) => ({ ...current, [subject]: e.target.value }))}
              />
            </label>
          ))}
        </div>
      ) : (
        <div className="pb-flow">
          <label htmlFor="pb-create-book">Book
            <select id="pb-create-book" className="pb-select" aria-label="Book" value={book} onChange={(e) => { setBook(e.target.value); setTopicCounts({}) }}>
              {PRACTICE_MODULES.map((subject) => <option key={subject}>{subject}</option>)}
            </select>
          </label>
          <div className="pb-count-grid">
            {mainTopics.map((topic) => (
              <label key={topic} className="pb-count-row">
                <span>{topic}<small>{topicAvailable(book, topic)} available</small></span>
                <input
                  className="pb-input"
                  type="number"
                  min={0}
                  max={topicAvailable(book, topic)}
                  inputMode="numeric"
                  value={topicCounts[topic] ?? ''}
                  placeholder="0"
                  onChange={(e) => setTopicCounts((current) => ({ ...current, [topic]: e.target.value }))}
                />
              </label>
            ))}
          </div>
        </div>
      )}
      {total > 200 && <p className="pb-helper">Formal tests are limited to 200 questions. Lower the numbers or use continuous module practice.</p>}
      <div className="pb-actions pb-end"><p className="pb-helper" aria-live="polite">{allowed ? `${allowed} ${allowed === 1 ? 'question' : 'questions'} in this test` : 'Enter how many questions to take.'}</p>
        <button className="pb-button-primary" disabled={busy || !allowed}>{busy ? 'Starting…' : 'Begin test'}<ArrowRight aria-hidden="true" /></button></div>
    </form>
  </>
}

export function QuestionNote({ q, hooks }: { q: Question; hooks: Pick<Hooks, 'busy' | 'progress' | 'onNote'> }) {
  const saved = hooks.progress.notes[q.id] ?? ''
  const [draft, setDraft] = useState(saved)
  useEffect(() => {
    setDraft(saved)
  }, [q.id, saved])
  if (!hooks.onNote) return null
  return (
    <form
      className="pb-question-note pb-flow"
      onSubmit={(e) => {
        e.preventDefault()
        void hooks.onNote?.(q.id, draft)
      }}
    >
      <label>
        Your note
        <textarea
          id={`pb-note-${q.id}`}
          className="pb-textarea"
          name="note"
          maxLength={2000}
          rows={3}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Write your own reminder for this question"
        />
      </label>
      <button type="submit" className="pb-button-ghost" disabled={hooks.busy}>
        {hooks.busy ? 'Saving…' : 'Save note'}
      </button>
    </form>
  )
}

function QuestionTools({ q, hooks, reviewed }: { q: Question; hooks: Hooks; reviewed?: boolean }) {
  return (
    <div className="pb-flow">
      <div className="pb-actions pb-question-tools">
        {reviewed && hooks.canMedai !== false && <button className="pb-button-ghost" onClick={() => hooks.onMedai(q)}><Sparkles aria-hidden="true" /> Need Dr Cat help?</button>}
        {hooks.canBookmark && <button className="pb-button-ghost" disabled={hooks.busy} aria-pressed={hooks.progress.flags.includes(q.id)} onClick={() => void hooks.onBookmark(q.id)}><Bookmark aria-hidden="true" /> Bookmark</button>}
        {hooks.onNote && (
          <button
            type="button"
            className="pb-button-ghost"
            onClick={() => document.getElementById(`pb-note-${q.id}`)?.focus()}
          >
            <NotebookPen aria-hidden="true" /> Note
          </button>
        )}
        {hooks.onReport && <button className="pb-button-ghost" onClick={() => hooks.onReport?.(q.id)}><Flag aria-hidden="true" /> Report issue</button>}
      </div>
      <QuestionNote q={q} hooks={hooks} />
    </div>
  )
}

export function LiveQuestion({ q, test, remaining, hooks, onAnswer, onFinish }: {
  q: Question; test: Test; remaining: number | null; hooks: Hooks; onAnswer: (pick: number) => void; onFinish: () => void;
}) {
  const [pick, setPick] = useState<number | null>(null)
  const [ending, setEnding] = useState(false)
  const expired = remaining === 0
  const { struck, toggle: toggleStrike } = useStruckChoices(q.id)
  return <article className="pb-panel pb-quiz pb-flow">
    <div className="pb-section-title">
      <p className="pb-eyebrow">{q.subject} / {mainTopicFor(q.subject, q.topic)}</p>
      {questionSubtopic(q.subject, q.topic) && <p className="pb-subtopic-ref">{questionSubtopic(q.subject, q.topic)}</p>}
    </div>
    <div className="pb-section-title"><h1>Question {test.answers.length + 1} of {test.ids.length}</h1>
      {remaining !== null && <span className="pb-badge" role="timer" aria-label="Time remaining"><Clock size={16} aria-hidden="true" />{Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}</span>}</div>
    <progress aria-label="Test progress" value={test.answers.length} max={test.ids.length} />
    <p className="stem" id="pb-stem"><Highlightable id={q.id} field="stem" text={q.stem} highlights={hooks.progress.highlights} onSave={hooks.onHighlight} /></p>
    <form className="pb-flow" onSubmit={(e) => e.preventDefault()}>
      <AnswerChoices
        questionId={q.id}
        choices={q.choices}
        pick={pick}
        struck={struck}
        disabled={hooks.busy || expired}
        highlights={hooks.progress.highlights}
        onPick={(index) => { setPick(index); if (!hooks.busy && !expired) onAnswer(index) }}
        onToggleStrike={toggleStrike}
        onHighlight={hooks.onHighlight}
      />
      <div className="pb-actions">
        <button type="button" className="pb-button-ghost" disabled={hooks.busy || expired} onClick={() => onAnswer(-1)}>Skip question</button>
      </div>
    </form>
    <QuestionTools q={q} hooks={hooks} />
    {expired ? <div className="pb-callout" role="status"><p>Time is up. See the results for the answers you submitted.</p><button className="pb-button-primary" disabled={hooks.busy} onClick={onFinish}>View results</button></div> :
      ending ? <div className="pb-callout pb-flow"><p>End this test now? The remaining questions will be counted as unanswered.</p><div className="pb-actions">
        <button className="pb-button-primary" onClick={onFinish} disabled={hooks.busy}>End and see results</button><button className="pb-button-ghost" onClick={() => setEnding(false)}>Keep studying</button></div></div> :
        <button className="pb-button-ghost pb-end-test" disabled={hooks.busy} onClick={() => setEnding(true)}>End test</button>}
  </article>
}

export function AnswerReview({ q, answer, hooks, next, last, onRetry }: { q?: Question; answer: Answer; hooks: Hooks; next?: () => void; last?: boolean; onRetry?: () => void }) {
  if (!q || q.answer === undefined) {
    return (
      <article className="pb-panel pb-quiz pb-flow">
        {q && <p className="stem"><Highlightable id={q.id} field="stem" text={q.stem} highlights={hooks.progress.highlights} onSave={hooks.onHighlight} /></p>}
        {q && (
          <ol className="pb-review-options">
            {q.choices.map((choice, i) => (
              <li key={i} className={`pb-option ${i === answer.pick ? 'bad' : ''}`}>
                <b aria-hidden="true">{String.fromCharCode(65 + i)}</b>
                <span>{plainInline(choice)}{i === answer.pick ? <small>Your answer</small> : null}</span>
              </li>
            ))}
          </ol>
        )}
        <EmptyState icon={HelpCircle} title="Explanation unavailable" description="Your answer was saved. Retry to load the official explanation, or continue to the next question.">
          {onRetry && <button type="button" className="pb-button-primary" onClick={onRetry}>Retry explanation</button>}
          {next && <button type="button" className="pb-button-ghost" onClick={next}>{last ? 'See results' : 'Next question'}</button>}
        </EmptyState>
      </article>
    )
  }
  const status = answer.ok ? 'Correct answer' : answer.pick < 0 ? 'Question skipped' : 'Not quite — review the reasoning';
  return <article className="pb-panel pb-quiz pb-flow">
    <div className="pb-section-title">
      <p className="pb-eyebrow">{q.subject} / {mainTopicFor(q.subject, q.topic)}</p>
      {questionSubtopic(q.subject, q.topic) && <p className="pb-subtopic-ref">{questionSubtopic(q.subject, q.topic)}</p>}
    </div>
    {next ? <h1 className={`pb-answer-status ${answer.ok ? 'is-correct' : answer.pick < 0 ? '' : 'is-incorrect'}`} aria-live="polite">
      {answer.ok ? <CircleCheck aria-hidden="true" /> : answer.pick < 0 ? <HelpCircle aria-hidden="true" /> : <CircleX aria-hidden="true" />}
      {status}
    </h1> : <h2 className={`pb-answer-status ${answer.ok ? 'is-correct' : answer.pick < 0 ? '' : 'is-incorrect'}`}>
      {answer.ok ? <CircleCheck aria-hidden="true" /> : answer.pick < 0 ? <HelpCircle aria-hidden="true" /> : <CircleX aria-hidden="true" />}{status}
    </h2>}
    <div className={`pb-drcat-note ${answer.ok ? 'is-correct' : ''}`} role="status">
      <Image src="/logo.png" alt="" width={40} height={40} />
      <div>
        <strong>Dr Cat</strong>
        <p>{drCatReaffirmation(answer.ok, answer.pick, q.id, hooks.name)}</p>
      </div>
    </div>
    <p className="stem"><Highlightable id={q.id} field="stem" text={q.stem} highlights={hooks.progress.highlights} onSave={hooks.onHighlight} /></p>
    <ol className="pb-review-options">
      {q.choices.map((choice, i) => {
        const correct = i === q.answer, selected = i === answer.pick
        return <li key={i} className={`pb-option ${correct ? 'good' : selected ? 'bad' : ''}`}><b aria-hidden="true">{String.fromCharCode(65 + i)}</b>
          <span><Highlightable id={q.id} field={`choice-${i}`} text={choice} highlights={hooks.progress.highlights} onSave={hooks.onHighlight} />{(correct || selected) && <small>{correct && <Check size={14} aria-hidden="true" />}{correct ? 'Correct option' : 'Your answer'}{correct && selected ? ' · your answer' : ''}</small>}</span>
        </li>
      })}
    </ol>
    <section className="pb-explain pb-review-card">{next ? <h2>Explanation</h2> : <h3>Explanation</h3>}
      {q.why && hasRichContent(q.why) ? <RichContent source={q.why} renderText={(text, i) => <Highlightable id={q.id} field={`why-${i}`} text={text} highlights={hooks.progress.highlights} onSave={hooks.onHighlight} />} /> : <div><strong>Deciding clue</strong><p><Highlightable id={q.id} field="why" text={(q.why || 'An explanation has not been published for this question.').split(/(?<=\.)\s/)[0]} highlights={hooks.progress.highlights} onSave={hooks.onHighlight} /></p></div>}
      {answer.pick >= 0 && <div><strong>Your choice</strong><p>{plainInline(q.choices[answer.pick] ?? '')}</p></div>}
      {!answer.ok && q.answer !== undefined && <div><strong>What would change it?</strong><p>The keyed option is {plainInline(q.choices[q.answer] ?? '')}. Compare that with the choice you made.</p></div>}
      {!(q.why && hasRichContent(q.why)) && <details><summary>Other options and full explanation</summary><p><Highlightable id={q.id} field="why-full" text={q.why || 'An explanation has not been published for this question.'} highlights={hooks.progress.highlights} onSave={hooks.onHighlight} /></p></details>}
      <small>Source: {q.ref || 'Source not yet verified'}</small>
    </section>
    {next && hooks.canMedai !== false && !answer.ok && answer.pick >= 0 && !hooks.progress.tests.flatMap((t) => t.answers).filter((a) => !a.ok && a.pick >= 0 && a !== answer).length &&
      <p className="pb-callout">Want to know which clue mattered most? Open Dr Cat for a question-specific explanation.</p>}
    <QuestionTools q={q} hooks={hooks} reviewed />
    {next && <div className="pb-actions pb-end"><button className="pb-button-primary" onClick={next}>{last ? 'See results' : 'Next question'} <ArrowRight aria-hidden="true" /></button></div>}
  </article>
}

function scoreTone(value: number | null): 'good' | 'mid' | 'low' | undefined {
  if (value === null) return undefined
  if (value >= 75) return 'good'
  if (value >= 50) return 'mid'
  return 'low'
}

function formatStudyDuration(ms: number) {
  if (ms < 60_000) return `${Math.max(1, Math.round(ms / 1000))}s`
  const minutes = Math.round(ms / 60_000)
  if (minutes < 60) return `${minutes} min`
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`
}

function ResultsCoach({
  progress,
  catalog,
  comparison,
  weak,
  slow,
  recap,
  unanswered,
  missedIds,
  hooks,
  onPractiseTopic,
  onContinueUnanswered,
}: {
  progress: Progress
  catalog: CatalogItem[]
  comparison: { previousAccuracy: number; currentAccuracy: number; delta: number } | null
  weak: { topic: string; missed: number; answered: number; accuracy: number }[]
  slow: { id: string; seconds: number; label: string }[]
  recap: { title: string; intro: string; lines: string[] } | null
  unanswered: number
  missedIds: string[]
  hooks: Hooks
  onPractiseTopic?: (topic: string) => void
  onContinueUnanswered?: () => void
}) {
  const daily = dailyStudyProgress(progress, catalog)
  const bookmarkMissed = async () => {
    const flagged = new Set(hooks.progress.flags)
    for (const id of missedIds) {
      if (flagged.has(id)) continue
      flagged.add(id)
      await hooks.onBookmark(id)
    }
  }
  return (
    <div className="pb-result-coach pb-flow">
      <p className="pb-helper">
        {daily.streak} day streak · {daily.answered} of {daily.goal} questions today
        {daily.met ? ' · today’s goal is done' : ' · keep going to finish today’s goal'}
      </p>
      {comparison && (
        <p className="pb-badge">
          {comparison.delta === 0
            ? `Same ${comparison.currentAccuracy}% as your last attempt on this topic`
            : `${comparison.delta > 0 ? 'Up' : 'Down'} ${Math.abs(comparison.delta)} points vs your last attempt (${comparison.previousAccuracy}% → ${comparison.currentAccuracy}%)`}
        </p>
      )}
      {recap && (
        <section className="pb-drcat-note" role="status">
          <Image src="/logo.png" alt="" width={40} height={40} />
          <div>
            <strong>{recap.title}</strong>
            <p>{recap.intro}</p>
            <ul className="pb-result-recap">
              {recap.lines.map((line) => <li key={line}>{line}</li>)}
            </ul>
          </div>
        </section>
      )}
      {weak.length > 0 && (
        <section className="pb-flow">
          <h3>Weak areas</h3>
          {weak.slice(0, 4).map((area) => (
            <div key={area.topic} className="pb-tool-row">
              <div>
                <strong>{area.topic}</strong>
                <p className="pb-helper">{area.missed} missed · {area.accuracy}% accuracy</p>
              </div>
              {onPractiseTopic && <button type="button" className="pb-button-ghost" onClick={() => onPractiseTopic(area.topic)}>Practise</button>}
            </div>
          ))}
        </section>
      )}
      {slow.length > 0 && (
        <section className="pb-flow">
          <h3>Longest questions</h3>
          {slow.slice(0, 3).map((item) => (
            <p key={item.id} className="pb-helper">{item.label} · {item.seconds}s</p>
          ))}
        </section>
      )}
      <div className="pb-actions">
        {unanswered > 0 && onContinueUnanswered && (
          <button type="button" className="pb-button-primary" onClick={onContinueUnanswered}>Continue unanswered</button>
        )}
        {missedIds.length > 0 && hooks.canBookmark && (
          <button type="button" className="pb-button-ghost" disabled={hooks.busy} onClick={() => void bookmarkMissed()}>Bookmark missed questions</button>
        )}
      </div>
    </div>
  )
}

function ResultsBreakdown({
  correct,
  incorrect,
  skipped,
  unanswered,
}: {
  correct: number
  incorrect: number
  skipped: number
  unanswered: number
}) {
  return (
    <div className="pb-result-stats">
      <div className="pb-result-stat is-correct"><strong>{correct}</strong><span>Correct</span></div>
      <div className="pb-result-stat is-incorrect"><strong>{incorrect}</strong><span>Incorrect</span></div>
      <div className="pb-result-stat"><strong>{skipped}</strong><span>Skipped</span></div>
      <div className="pb-result-stat"><strong>{unanswered}</strong><span>Unanswered</span></div>
    </div>
  )
}

export function TestResults({ test, catalog, question, hooks, earned, onPractice, onRetry, onRetryMissed, onPractiseTopic, loading }: {
  test: Test; catalog: CatalogItem[]; question: (id: string) => Question | undefined; hooks: Hooks; earned: boolean; onPractice: () => void; onRetry?: (id: string) => void; onRetryMissed?: () => void; onPractiseTopic?: (topic: string) => void; loading?: boolean;
}) {
  const [filter, setFilter] = useState(false)
  const [celebrate, setCelebrate] = useState(earned)
  useEffect(() => {
    if (!earned) return
    const timer = window.setTimeout(() => setCelebrate(false), 1600)
    return () => window.clearTimeout(timer)
  }, [earned])
  const score = scoreOf(test)
  const correct = test.answers.filter((a) => a.ok).length
  const attempted = test.answers.filter((a) => a.pick >= 0).length
  const skipped = test.answers.filter((a) => a.pick < 0).length
  const incorrect = test.answers.filter((a) => !a.ok && a.pick >= 0).length
  const total = testSize(test)
  const unanswered = Math.max(0, total - test.answers.length)
  const accuracy = attempted ? Math.round((100 * correct) / attempted) : null
  const substantive = attempted >= SUBSTANTIVE_TEST && attempted === total
  const outstanding = substantive && score >= 90
  const headline = outstanding ? score === 100 ? 'A perfect round!' : 'Outstanding work!' :
    substantive && score >= 75 ? 'Great progress!' : substantive && score >= 60 ? 'You’re making progress.' :
      substantive || !attempted ? 'Every question is a chance to learn.' : 'Practice round complete.'
  const improvement = comparableImprovement(test, hooks.progress.tests, catalog)
  const missed = [...new Set(test.answers.filter((a) => !a.ok && a.pick >= 0).map((a) => question(a.id)?.topic).filter(Boolean))].slice(0, 3)
  const lastAt = Math.max(test.completedAt ?? 0, ...test.answers.map((answer) => answer.at ?? 0), test.started)
  const duration = lastAt > test.started ? formatStudyDuration(lastAt - test.started) : null
  const [visible, setVisible] = useState(20)
  const matched = test.answers.filter((a) => !filter || (!a.ok && a.pick >= 0))
  const rows = matched.slice(0, visible)
  const reviewIncorrect = () => {
    setFilter(true)
    window.requestAnimationFrame(() => document.getElementById('answer-review')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }
  return <>
    <PageIntro label={test.until ? 'Timed practice' : 'Tutor practice'} title="Test results" />
    <section className="pb-panel pb-result pb-flow">
      {celebrate && outstanding && <div className="pb-confetti" aria-hidden="true">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ '--i': i } as React.CSSProperties} />)}</div>}
        <div className="pb-ring-card"><ScoreRing label="Test accuracy" value={accuracy ?? Math.round(score)} tone={scoreTone(accuracy ?? Math.round(score))} /><div>
        <p className="pb-eyebrow"><Trophy size={17} aria-hidden="true" /> Round summary</p><h2>{headline}</h2>
        <p><strong>{correct} of {total} correct</strong> · {accuracy === null ? 'No answers submitted' : `${accuracy}% accuracy on answered questions`}</p>
        <p className="pb-helper">{duration ? `Elapsed time on this round: ${duration}. Active answering time is capped at two minutes per question.` : 'Review each explanation before you start the next round.'}</p>
      </div></div>
      <ResultsBreakdown correct={correct} incorrect={incorrect} skipped={skipped} unanswered={unanswered} />
      <p>{outstanding ? 'You demonstrated an excellent understanding of this question set.' :
        missed.length ? `A useful next step: revisit ${missed.join(', ')} in the answer review below.` :
        'Use the answer review to consolidate your reasoning before your next round.'}</p>
      {improvement !== null && improvement >= 10 && <p className="pb-badge">Up {Math.round(improvement)} points vs. your previous comparable round on unseen questions</p>}
      <ResultsCoach
        progress={hooks.progress}
        catalog={catalog}
        comparison={null}
        weak={weakAreas(test.answers, (id) => question(id)?.topic ?? catalog.find((item) => item.id === id)?.topic)}
        slow={testTimings(test.started, test.answers).map((item) => ({
          ...item,
          label: question(item.id)?.topic ?? catalog.find((row) => row.id === item.id)?.topic ?? 'Question',
        }))}
        recap={drCatMistakeRecap(
          test.answers.filter((answer) => !answer.ok && answer.pick >= 0).map((answer) => {
            const reviewed = question(answer.id)
            return { id: answer.id, topic: reviewed?.topic ?? catalog.find((item) => item.id === answer.id)?.topic, why: reviewed?.why }
          }),
          hooks.name,
        )}
        unanswered={unanswered}
        missedIds={test.answers.filter((answer) => !answer.ok && answer.pick >= 0).map((answer) => answer.id)}
        hooks={hooks}
        onPractiseTopic={onPractiseTopic}
      />
      {loading && <p className="pb-helper">Loading explanations…</p>}
      <div className="pb-actions"><a className="pb-button-primary" href="#answer-review">Review answers</a>
        {incorrect > 0 && <button type="button" className="pb-button-ghost" onClick={reviewIncorrect}>Review incorrect</button>}
        {incorrect > 0 && onRetryMissed && <button type="button" className="pb-button-ghost" onClick={onRetryMissed}>Retry missed questions</button>}
        <button className="pb-button-ghost" onClick={onPractice}>Continue practicing</button>
        {celebrate && outstanding && <button className="pb-button-ghost pb-skip-celebration" onClick={() => setCelebrate(false)}>Skip celebration</button>}</div>
    </section>
    <div id="answer-review" className="pb-section-title"><h2>Answer review</h2><button className="pb-button-ghost" aria-pressed={filter} onClick={() => setFilter(!filter)}>{filter ? 'Show all submitted answers' : 'Show incorrect only'}</button></div>
    {rows.length ? rows.map((a, i) => {
      const reviewed = question(a.id)
      if (loading && (!reviewed || reviewed.answer === undefined)) {
        return <article key={`${a.id}-${i}`} className="pb-panel pb-flow"><p className="pb-helper">Loading explanation…</p></article>
      }
      return <AnswerReview key={`${a.id}-${i}`} q={reviewed} answer={a} hooks={hooks} onRetry={onRetry ? () => onRetry(a.id) : undefined} />
    }) :
      <p className="pb-callout">{filter ? 'No incorrect answers to review.' : 'No answers were submitted in this round.'}</p>}
    {matched.length > rows.length && <button type="button" className="pb-button-ghost" onClick={() => setVisible((count) => count + 20)}>Show more reviews</button>}
  </>
}

export function ModuleResults({
  subject,
  topic,
  moduleState,
  question,
  catalog,
  hooks,
  loading,
  onBack,
  onPractice,
  onRetry,
  onRetryMissed,
  onPractiseTopic,
  onContinueUnanswered,
}: {
  subject: string
  topic: string
  moduleState: ModuleState
  question: (id: string) => Question | undefined
  catalog: CatalogItem[]
  hooks: Hooks
  loading?: boolean
  onBack: () => void
  onPractice: () => void
  onRetry?: (id: string) => void
  onRetryMissed?: () => void
  onPractiseTopic?: (topic: string) => void
  onContinueUnanswered?: () => void
}) {
  const [filter, setFilter] = useState(false)
  const summary = moduleScore(moduleState)
  const answers = moduleState.ids.flatMap((id) => {
    const latest = moduleState.latest[id]
    if (!latest) return []
    return [{ id, pick: latest.pick, ok: latest.ok }]
  })
  const [visible, setVisible] = useState(20)
  const matched = answers.filter((answer) => !filter || (!answer.ok && answer.pick >= 0))
  const rows = matched.slice(0, visible)
  const missed = [...new Set(answers.filter((answer) => !answer.ok && answer.pick >= 0).map((answer) => question(answer.id)?.topic).filter(Boolean))].slice(0, 3)
  const timingAttempts = moduleState.attempts.length
    ? moduleState.attempts
    : Object.entries(moduleState.latest).map(([id, status]) => ({ id, ...status }))
  const times = timingAttempts.map((attempt) => attempt.at).filter(Boolean)
  const duration = times.length >= 2 ? formatStudyDuration(Math.max(...times) - Math.min(...times)) : null
  const headline = summary.accuracy !== null && summary.accuracy >= 90 && summary.answered >= 5 ? 'Outstanding work!' :
    summary.accuracy !== null && summary.accuracy >= 75 ? 'Great progress!' :
      summary.attempted ? 'Topic round complete.' : 'Every question is a chance to learn.'
  const reviewIncorrect = () => {
    setFilter(true)
    window.requestAnimationFrame(() => document.getElementById('answer-review')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }
  return <>
    <PageIntro label={`${subject} · ${topic}`} title="Topic results" />
    <section className="pb-panel pb-result pb-flow">
      <div className="pb-ring-card"><ScoreRing label="Topic accuracy" value={summary.accuracy} tone={scoreTone(summary.accuracy)} /><div>
        <p className="pb-eyebrow"><Trophy size={17} aria-hidden="true" /> Topic summary</p>
        <h2>{headline}</h2>
        <p><strong>{summary.correct} of {summary.total} correct</strong> · {summary.accuracy === null ? 'No answers submitted yet' : `${summary.accuracy}% accuracy on answered questions`}</p>
        <p className="pb-helper">{summary.attempted} of {summary.total} attempted{duration ? ` · ${duration} elapsed on this topic` : ' · timing unknown'}</p>
      </div></div>
      <ResultsBreakdown correct={summary.correct} incorrect={summary.incorrect} skipped={summary.skipped} unanswered={summary.unanswered} />
      <p>{missed.length ? `A useful next step: revisit ${missed.join(', ')} in the answer review below.` : 'Use the answer review to consolidate your reasoning before your next topic.'}</p>
      <ResultsCoach
        progress={hooks.progress}
        catalog={catalog}
        comparison={previousTopicComparison(timingAttempts)}
        weak={weakAreas(answers, (id) => question(id)?.topic ?? catalog.find((item) => item.id === id)?.topic)}
        slow={questionTimings(timingAttempts).map((item) => ({
          ...item,
          label: question(item.id)?.topic ?? catalog.find((row) => row.id === item.id)?.topic ?? 'Question',
        }))}
        recap={drCatMistakeRecap(
          answers.filter((answer) => !answer.ok && answer.pick >= 0).map((answer) => {
            const reviewed = question(answer.id)
            return { id: answer.id, topic: reviewed?.topic ?? catalog.find((item) => item.id === answer.id)?.topic, why: reviewed?.why }
          }),
          hooks.name,
        )}
        unanswered={summary.unanswered}
        missedIds={answers.filter((answer) => !answer.ok && answer.pick >= 0).map((answer) => answer.id)}
        hooks={hooks}
        onPractiseTopic={onPractiseTopic}
        onContinueUnanswered={onContinueUnanswered}
      />
      {loading && <p className="pb-helper">Loading explanations…</p>}
      <div className="pb-actions">
        <a className="pb-button-primary" href="#answer-review">Review answers</a>
        {summary.incorrect > 0 && <button type="button" className="pb-button-ghost" onClick={reviewIncorrect}>Review incorrect</button>}
        {summary.incorrect > 0 && onRetryMissed && <button type="button" className="pb-button-ghost" onClick={onRetryMissed}>Retry missed questions</button>}
        <button type="button" className="pb-button-ghost" onClick={onBack}>Back to topic</button>
        <button type="button" className="pb-button-ghost" onClick={onPractice}>All topics</button>
      </div>
    </section>
    <div id="answer-review" className="pb-section-title"><h2>Answer review</h2><button className="pb-button-ghost" aria-pressed={filter} onClick={() => setFilter(!filter)}>{filter ? 'Show all submitted answers' : 'Show incorrect only'}</button></div>
    {rows.length ? rows.map((answer, i) => {
      const reviewed = question(answer.id)
      if (loading && (!reviewed || reviewed.answer === undefined)) {
        return <article key={`${answer.id}-${i}`} className="pb-panel pb-flow"><p className="pb-helper">Loading explanation…</p></article>
      }
      return <AnswerReview key={`${answer.id}-${i}`} q={reviewed} answer={answer} hooks={hooks} onRetry={onRetry ? () => onRetry(answer.id) : undefined} />
    }) :
      <p className="pb-callout">{filter ? 'No incorrect answers to review.' : 'No answers were submitted in this topic.'}</p>}
    {matched.length > rows.length && <button type="button" className="pb-button-ghost" onClick={() => setVisible((count) => count + 20)}>Show more reviews</button>}
  </>
}
