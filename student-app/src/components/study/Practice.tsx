'use client'

import { ArrowRight, Bookmark, Check, CircleCheck, CircleX, Clock, Flag, HelpCircle, NotebookPen, Sparkles, Trophy } from 'lucide-react'
import Image from 'next/image'
import { useEffect, useState } from 'react'
import { testSize, type Answer, type Progress, type Test } from '@/lib/engine'
import { comparableImprovement, drCatReaffirmation, scoreOf, SUBSTANTIVE_TEST, type CatalogItem } from '@/lib/study-insights'
import { moduleScore, PRACTICE_MODULES, type ModuleState } from '@/lib/module-practice'
import { groupsForSubject, mainTopicFor, questionSubtopic } from '@/lib/topic-groups'
import { EmptyState, PageIntro, ScoreRing } from './StudyDesign'
import { Highlightable } from './Highlightable'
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
      <fieldset aria-describedby="pb-stem" disabled={hooks.busy || expired}><legend className="sr-only">Choose one answer</legend>
        {q.choices.map((choice, i) => <label key={i} className="pb-option pb-radio-option" onClick={(event) => { if (window.getSelection()?.toString()) event.preventDefault() }}>
          <input type="radio" name="answer" checked={i === pick} onChange={() => { if (window.getSelection()?.toString()) return; setPick(i); if (!hooks.busy && !expired) onAnswer(i) }} />
          <b aria-hidden="true">{String.fromCharCode(65 + i)}</b><Highlightable id={q.id} field={`choice-${i}`} text={choice} highlights={hooks.progress.highlights} onSave={hooks.onHighlight} /></label>)}
      </fieldset>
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
                <span>{choice}{i === answer.pick ? <small>Your answer</small> : null}</span>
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
    {next ? <h1 className={`pb-answer-status ${answer.ok ? 'is-correct' : ''}`} aria-live="polite">
      {answer.ok ? <CircleCheck aria-hidden="true" /> : answer.pick < 0 ? <HelpCircle aria-hidden="true" /> : <CircleX aria-hidden="true" />}
      {status}
    </h1> : <h2 className={`pb-answer-status ${answer.ok ? 'is-correct' : ''}`}>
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
    <section className="pb-explain pb-flow">{next ? <h2>Explanation</h2> : <h3>Explanation</h3>}<p><Highlightable id={q.id} field="why" text={q.why || 'An explanation has not been published for this question.'} highlights={hooks.progress.highlights} onSave={hooks.onHighlight} /></p>{q.ref && <small>Reference: {q.ref}</small>}</section>
    {next && hooks.canMedai !== false && !answer.ok && answer.pick >= 0 && !hooks.progress.tests.flatMap((t) => t.answers).filter((a) => !a.ok && a.pick >= 0 && a !== answer).length &&
      <p className="pb-callout">Want to know which clue mattered most? Open Dr Cat for a question-specific explanation.</p>}
    <QuestionTools q={q} hooks={hooks} reviewed />
    {next && <div className="pb-actions pb-end"><button className="pb-button-primary" onClick={next}>{last ? 'See results' : 'Next question'} <ArrowRight aria-hidden="true" /></button></div>}
  </article>
}

export function TestResults({ test, catalog, question, hooks, earned, onPractice, onRetry, loading }: {
  test: Test; catalog: CatalogItem[]; question: (id: string) => Question | undefined; hooks: Hooks; earned: boolean; onPractice: () => void; onRetry?: (id: string) => void; loading?: boolean;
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
  const total = testSize(test)
  const substantive = attempted >= SUBSTANTIVE_TEST && attempted === total
  const outstanding = substantive && score >= 90
  const headline = outstanding ? score === 100 ? 'A perfect round!' : 'Outstanding work!' :
    substantive && score >= 75 ? 'Great progress!' : substantive && score >= 60 ? 'You’re making progress.' :
      substantive || !attempted ? 'Every question is a chance to learn.' : 'Practice round complete.'
  const improvement = comparableImprovement(test, hooks.progress.tests, catalog)
  const missed = [...new Set(test.answers.filter((a) => !a.ok && a.pick >= 0).map((a) => question(a.id)?.topic).filter(Boolean))].slice(0, 3)
  const rows = test.answers.filter((a) => !filter || (!a.ok && a.pick >= 0))
  return <>
    <PageIntro label={test.until ? 'Timed practice' : 'Tutor practice'} title="Test results" />
    <section className="pb-panel pb-result pb-flow">
      {celebrate && outstanding && <div className="pb-confetti" aria-hidden="true">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ '--i': i } as React.CSSProperties} />)}</div>}
        <div className="pb-ring-card"><ScoreRing label="Test score" value={Math.round(score)} /><div>
        <p className="pb-eyebrow"><Trophy size={17} aria-hidden="true" /> Round summary</p><h2>{headline}</h2>
        <p><strong>{correct} of {total} correct</strong> · {total - attempted} unanswered</p>
      </div></div>
      <p>{outstanding ? 'You demonstrated an excellent understanding of this question set.' :
        missed.length ? `A useful next step: revisit ${missed.join(', ')} in the answer review below.` :
        'Use the answer review to consolidate your reasoning before your next round.'}</p>
      {improvement !== null && improvement >= 10 && <p className="pb-badge">Up {Math.round(improvement)} points vs. your previous comparable round on unseen questions</p>}
      {loading && <p className="pb-helper">Loading explanations…</p>}
      <div className="pb-actions"><a className="pb-button-primary" href="#answer-review">Review answers</a><button className="pb-button-ghost" onClick={onPractice}>Continue practicing</button>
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
  </>
}

export function ModuleResults({
  subject,
  topic,
  moduleState,
  question,
  hooks,
  loading,
  onBack,
  onPractice,
  onRetry,
}: {
  subject: string
  topic: string
  moduleState: ModuleState
  question: (id: string) => Question | undefined
  hooks: Hooks
  loading?: boolean
  onBack: () => void
  onPractice: () => void
  onRetry?: (id: string) => void
}) {
  const [filter, setFilter] = useState(false)
  const summary = moduleScore(moduleState)
  const answers = moduleState.ids.flatMap((id) => {
    const latest = moduleState.latest[id]
    if (!latest) return []
    return [{ id, pick: latest.pick, ok: latest.ok }]
  })
  const rows = answers.filter((answer) => !filter || (!answer.ok && answer.pick >= 0))
  const headline = summary.attempted === summary.total && summary.score >= 90 ? 'Outstanding work!' :
    summary.attempted === summary.total && summary.score >= 75 ? 'Great progress!' :
      summary.attempted ? 'Topic round complete.' : 'Every question is a chance to learn.'
  return <>
    <PageIntro label={`${subject} · ${topic}`} title="Topic results" />
    <section className="pb-panel pb-result pb-flow">
      <div className="pb-ring-card"><ScoreRing label="Topic score" value={summary.score} /><div>
        <p className="pb-eyebrow"><Trophy size={17} aria-hidden="true" /> Topic summary</p>
        <h2>{headline}</h2>
        <p><strong>{summary.correct} of {summary.total} correct</strong> · {summary.unanswered} unanswered · {summary.skipped} skipped</p>
      </div></div>
      <p>Use the answer review to consolidate your reasoning before your next topic.</p>
      {loading && <p className="pb-helper">Loading explanations…</p>}
      <div className="pb-actions">
        <a className="pb-button-primary" href="#answer-review">Review answers</a>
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
  </>
}
