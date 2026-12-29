'use client'

import {
  Activity, ArrowRight, Baby, BookOpen, Bookmark, CalendarClock, CalendarDays, ChartNoAxesCombined,
  ChevronRight, ClipboardList, Clock, Cross, CreditCard, Ellipsis, Flame, HeartHandshake, History,
  Layers, LayoutDashboard, LockKeyhole, MessagesSquare, NotebookPen, RotateCcw, Scissors,
  ShieldCheck, Sparkles, Stethoscope, Target, Trophy, UserRound, Venus, X,
  type LucideIcon,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import type { Progress } from '@/lib/engine'
import { communityUnreadLabel } from '@/lib/community-unread'
import { coverageLabel, DAILY_FLASHCARDS, DAILY_QUESTIONS, examDays, milestones, milestoneName, shiftDate, studyDate, studyGreeting, studyInsights, type CatalogItem } from '@/lib/study-insights'

export const icons: Record<string, LucideIcon> = {
  Dashboard: LayoutDashboard,
  'Create test': ClipboardList,
  'Previous tests': History,
  Performance: ChartNoAxesCombined,
  Progress: ChartNoAxesCombined,
  Saved: Bookmark,
  Planner: CalendarDays,
  Flashcards: Layers,
  Notebook: NotebookPen,
  Bookmarks: Bookmark,
  Discussion: MessagesSquare,
  Plans: CreditCard,
  Account: UserRound,
  MedAI: Sparkles,
  Admin: ShieldCheck,
  Achievements: Trophy,
}
const labels: Record<string, string> = {
  Dashboard: 'Home',
  'Create test': 'Practice',
  Progress: 'Progress',
  Saved: 'Saved',
  Account: 'Account',
  Discussion: 'Community',
  Planner: 'Planner',
  MedAI: 'Dr Cat',
}
const primary = ['Dashboard', 'Create test', 'Progress', 'Saved', 'Account']

export const progressViews = ['Performance', 'Previous tests', 'Achievements'] as const
export const savedViews = ['Bookmarks', 'Notebook', 'Flashcards'] as const

export function StudySectionTabs({
  tabs,
  view,
  onPick,
}: {
  tabs: readonly string[]
  view: string
  onPick: (view: string) => void
}) {
  return (
    <div className="pb-tabs" role="tablist" aria-label="Section">
      {tabs.map((name) => (
        <button
          key={name}
          type="button"
          role="tab"
          aria-selected={view === name}
          className="pb-button-ghost"
          onClick={() => onPick(name)}
        >
          {name === 'Previous tests' ? 'Test history' : name === 'Notebook' ? 'Notes' : name}
        </button>
      ))}
    </div>
  )
}

export function StudyNav({ items, view, communityUnread = 0, onGo }: { items: string[]; view: string; communityUnread?: number; onGo: (view: string) => void }) {
  const [more, setMore] = useState(false)
  const current = view === 'Results' ? 'Previous tests' : ['Custom test', 'Revision', 'Module'].includes(view) ? 'Create test' : view
  const unreadLabel = communityUnreadLabel(communityUnread)
  const item = (name: string) => {
    const Icon = icons[name]
    const badge = name === 'Discussion' && unreadLabel ? unreadLabel : ''
    return name === 'Admin' ? <Link key={name} href="/admin/dashboard" className="pb-nav-item"><Icon /> Admin portal</Link> : (
      <button key={name} type="button" className="pb-nav-item" aria-current={current === name ? 'page' : undefined}
        aria-label={badge ? `${labels[name] ?? name}, ${communityUnread} unread` : undefined}
        onClick={() => { setMore(false); onGo(name) }}>
        {Icon ? <Icon aria-hidden="true" /> : null}<span>{labels[name] ?? name}</span>
        {badge ? <span className="pb-nav-badge">{badge}</span> : null}
      </button>
    )
  }
  return (
    <aside className="pb-study-nav" id="study-nav">
      <nav className="pb-desktop-nav" aria-label="Study navigation">
        <p className="pb-eyebrow">Study</p>
        {primary
          .filter((key) => key === 'Progress' || key === 'Saved' || items.includes(key))
          .map((key) => {
            if (key === 'Progress') {
              const Icon = icons.Progress
              const active = progressViews.includes(view as (typeof progressViews)[number])
              return (
                <button
                  key={key}
                  type="button"
                  className="pb-nav-item"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => onGo('Performance')}
                >
                  <Icon aria-hidden="true" />
                  <span>{labels.Progress}</span>
                </button>
              )
            }
            if (key === 'Saved') {
              const Icon = icons.Saved
              const active = savedViews.includes(view as (typeof savedViews)[number])
              return (
                <button
                  key={key}
                  type="button"
                  className="pb-nav-item"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => onGo('Bookmarks')}
                >
                  <Icon aria-hidden="true" />
                  <span>{labels.Saved}</span>
                </button>
              )
            }
            return item(key)
          })}
        <p className="pb-eyebrow">More</p>
        {items
          .filter(
            (key) =>
              !primary.includes(key) &&
              !progressViews.includes(key as (typeof progressViews)[number]) &&
              !savedViews.includes(key as (typeof savedViews)[number]),
          )
          .map(item)}
      </nav>
      <nav className="pb-mobile-nav" aria-label="Study navigation" onKeyDown={(e) => {
        if (e.key === 'Escape' && more) { setMore(false); document.getElementById('pb-more-button')?.focus() }
      }}>
        {primary.filter((key) => items.includes(key)).map(item)}
        <button id="pb-more-button" type="button" className="pb-nav-item" aria-expanded={more} aria-controls="pb-more"
          onClick={() => setMore((old) => !old)}>
          {more ? <X aria-hidden="true" /> : <Ellipsis aria-hidden="true" />}<span>More</span>
          {unreadLabel ? <span className="pb-nav-badge">{unreadLabel}</span> : null}
        </button>
        <div className="pb-more-menu" id="pb-more" hidden={!more}>
          <p className="pb-eyebrow">Your library</p>
          {items.filter((key) => !primary.includes(key)).map(item)}
        </div>
      </nav>
    </aside>
  )
}

export function PageIntro({ label = 'Study space', title, description }: { label?: string; title: string; description?: string }) {
  return <header className="pb-page-intro"><p className="pb-eyebrow">{label}</p><h1>{title}</h1>{description && <p>{description}</p>}</header>
}

export function EmptyState({ icon: Icon, title, description, children }: { icon: LucideIcon; title: string; description: string; children?: ReactNode }) {
  return <section className="pb-panel pb-empty"><span className="pb-icon-tile"><Icon aria-hidden="true" /></span><h2>{title}</h2><p>{description}</p>{children}</section>
}

export function StudySkeleton({ label = 'Loading study space' }: { label?: string }) {
  return <div className="pb-skeleton-wrap" role="status" aria-label={label}><div className="pb-skeleton pb-skeleton--title" /><div className="pb-skeleton pb-skeleton--hero" /><div className="pb-skeleton-grid"><div className="pb-skeleton" /><div className="pb-skeleton" /><div className="pb-skeleton" /></div></div>
}

export function ScoreRing({ value, label, tone }: { value: number | null; label: string; tone?: 'good' | 'mid' | 'low' }) {
  return <div className={`pb-ring${tone ? ` is-${tone}` : ''}`} role="img" aria-label={`${label}: ${value === null ? 'not yet available' : `${value}%`}`}>
    <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" /><circle cx="50" cy="50" r="44" pathLength="100" strokeDasharray={`${value ?? 0} 100`} transform="rotate(-90 50 50)" /></svg>
    <span aria-hidden="true">{value === null ? '—' : `${value}%`}</span>
  </div>
}

const subjectStyle: Record<string, [LucideIcon, string, string]> = {
  'Medicine I': [Stethoscope, '#f3e6df', '#6e2f3c'], 'Medicine II': [Activity, '#efe4dc', '#7a3b45'],
  'Surgery I': [Scissors, '#f6ede3', '#885311'], 'Surgery II': [Cross, '#f3e8dc', '#8a4a32'],
  Paediatrics: [HeartHandshake, '#f6ebe4', '#8a4d45'], Gynaecology: [Venus, '#f8ecee', '#96394c'],
  Obstetrics: [Baby, '#f4e8ea', '#7a3d52'],
}

export function ActivityCalendar({ insights, length = 28 }: { insights: ReturnType<typeof studyInsights>; length?: number }) {
  const dayLabel = new Intl.DateTimeFormat('en-PK', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Karachi' })
  return (
    <section className="pb-panel pb-flow">
      <div className="pb-section-title"><h2><Flame aria-hidden="true" /> Study activity</h2><span className="pb-badge">Karachi time</span></div>
      <p className="pb-helper">{insights.current} day current streak · {insights.longest} day best · {insights.qualifies(insights.today) ? 'Today counts' : 'Today is still open'}</p>
      <div className="pb-activity" aria-label={`Last ${length} days`} role="list">
        {Array.from({ length }, (_, i) => {
          const date = shiftDate(insights.today, i - length + 1)
          const qualified = insights.qualifies(date)
          const count = insights.days.get(date)?.questions.size ?? 0
          const label = `${dayLabel.format(Date.parse(date))}: ${count} unique answers${qualified ? ', study goal met' : ''}`
          return <span key={date} role="listitem" aria-label={label} title={label} className={qualified ? 'met' : count ? 'partial' : ''}>{Number(date.slice(-2))}</span>
        })}
      </div>
      <p className="pb-helper">A study day counts after {DAILY_QUESTIONS} unique answers, {DAILY_FLASHCARDS} flashcards marked learned, or a completed study task. The calendar uses recorded activity dates.</p>
    </section>
  )
}

export function StudyOverview({ name, guest, exam, catalog, catalogCount, meta, progress, mode, limit, onGo, onPractice, onModule, withDrCat = false }: {
  name?: string; guest: boolean; exam?: string; catalog: CatalogItem[];
  meta?: { subject: string; publishedCount: number; demoAvailable?: number }[]; progress: Progress;
  catalogCount?: number;
  mode: 'home' | 'performance'; limit?: number;
  onGo: (view: string) => void; onPractice: (filters?: { subject?: string; pool?: string }) => void;
  onModule?: (subject: string) => void;
  withDrCat?: boolean;
}) {
  const [bankQuery, setBankQuery] = useState('')
  const s = studyInsights(progress, catalog)
  const bankSize = catalog.length || catalogCount || (meta ?? []).reduce((sum, row) => sum + (row.publishedCount || 0), 0)
  const test = progress.tests[0]
  const active = test && !test.done
  const target = examDays(exam)
  const availableIds = catalog.length ? new Set(catalog.map((q) => q.id)) : null
  const incorrect = [...s.latest].filter(([id, ok]) => !ok && (!availableIds || availableIds.has(id))).length
  const availableBookmarks = catalog.length
    ? catalog.filter((q) => progress.flags.includes(q.id)).length
    : progress.flags.length
  const due = progress.tasks.filter((item) => !item.done && item.detail <= s.today).length
  const unlearned = progress.cards.filter((card) => !card.done).length
  const subjects = [...new Set([...(meta ?? []).map((q) => q.subject), ...catalog.map((q) => q.subject)])]
  const weakTopic = [...s.latest].reduce((best, [id, ok]) => {
    if (ok) return best
    const topic = catalog.find((item) => item.id === id)?.topic
    if (!topic) return best
    const row = best.get(topic) ?? { missed: 0 }
    row.missed++
    best.set(topic, row)
    return best
  }, new Map<string, { missed: number }>())
  const weakest = [...weakTopic.entries()].sort((a, b) => b[1].missed - a[1].missed)[0]
  const next = active && weakest ? ['Worth another look', `${weakest[0]} still has ${weakest[1].missed} missed ${weakest[1].missed === 1 ? 'question' : 'questions'} on the latest attempt.`, () => onPractice({ pool: 'Incorrect' })] as const :
    active ? ['Resume your practice test', `${test.answers.length} of ${test.ids.length} questions submitted.`, () => onPractice()] as const :
    incorrect ? ['Review incorrect questions', `${incorrect} question${incorrect === 1 ? '' : 's'} still missed on your latest attempt.`, () => onPractice({ pool: 'Incorrect' })] as const :
    availableBookmarks ? ['Review your bookmarks', `${availableBookmarks} available question${availableBookmarks === 1 ? '' : 's'} saved for later.`, () => onPractice({ pool: 'Marked' })] as const :
    due ? ['Return to your study plan', `${due} open ${due === 1 ? 'task is' : 'tasks are'} due today or earlier.`, () => onGo('Planner')] as const :
    unlearned ? ['Review your flashcards', `${unlearned} ${unlearned === 1 ? 'card is' : 'cards are'} not yet marked learned.`, () => onGo('Flashcards')] as const :
    ['Start with a short tutor round', 'See the explanation as soon as you answer each question.', () => onPractice()] as const
  if (mode === 'performance') {
    const byId = new Map(catalog.map((q) => [q.id, q]))
    const answers = progress.tests.flatMap((t) => t.answers).filter((a) => a.pick >= 0)
    const stats = (key: 'topic' | 'subject') => {
      const rows = new Map<string, { correct: number; total: number }>()
      // Use the latest attempt per question so a single repeatedly practiced item
      // cannot masquerade as a topic with enough evidence.
      for (const [id, ok] of s.latest) {
        const label = byId.get(id)?.[key]
        if (!label) continue
        const row = rows.get(label) ?? { correct: 0, total: 0 }
        row.total++
        row.correct += Number(ok)
        rows.set(label, row)
      }
      return [...rows]
    }
    const revisit = stats('topic').filter(([, row]) => row.total >= 5 && row.correct / row.total < 0.7)
      .sort(([, a], [, b]) => a.correct / a.total - b.correct / b.total)[0]
    return <>
      <PageIntro label="Progress" title="Performance" description="See what is sticking and where a second look might help." />
      {!s.answered ? <EmptyState icon={Target} title="Your progress starts here" description="Answer a few questions to see your accuracy, coverage, and study patterns."><button className="pb-button-primary" onClick={() => onPractice()}>Start practicing</button></EmptyState> :
        <div className="pb-two-col">
          <section className="pb-panel pb-ring-card"><ScoreRing value={s.latestAccuracy} label="Latest accuracy" /><div><h2>Latest accuracy</h2><p>{s.latestCorrect} correct · {Math.max(0, s.latestAnswered - s.latestCorrect)} incorrect</p><p className="pb-helper">Latest attempt on each question. All submissions, including repeats: {s.correct} correct of {s.answered}.</p></div></section>
          <section className="pb-panel pb-ring-card"><ScoreRing value={bankSize ? Math.round((100 * s.covered) / bankSize) : s.coverage} label="Bank coverage" /><div><h2>Bank coverage</h2><p>{s.covered} of {bankSize} available questions</p><p className="pb-helper">Unique questions only.</p></div></section>
        </div>}
      <ActivityCalendar insights={s} />
      <div className="pb-two-col">
        <section className="pb-panel pb-flow"><h2>Subject performance</h2>
          {stats('subject').length ? stats('subject').map(([name, row]) => <div key={name} className="pb-bar-row"><span>{name}</span><strong>{row.correct}/{row.total}</strong><progress aria-label={`${name}: correct on latest attempt`} value={row.correct} max={row.total} /></div>) : <p className="pb-helper">Subject results will appear after your first answers.</p>}
        </section>
        <section className="pb-panel pb-flow"><h2>Recent trends</h2>
          {[7, 30].map((days) => {
            const rows = [...s.days].filter(([date]) => date >= shiftDate(s.today, 1 - days) && date <= s.today)
            const n = rows.reduce((a, [, d]) => a + d.answered, 0), ok = rows.reduce((a, [, d]) => a + d.correct, 0)
            return <p key={days}><strong>Last {days} days</strong><br /><span className="pb-helper">{n ? `${n} submitted · ${Math.round(100 * ok / n)}% accuracy` : 'No dated answers yet'}</span></p>
          })}
          <p className="pb-helper">Active answering time: {studyTime(s.seconds)}. Gaps over two minutes are excluded. Elapsed topic time is shown separately on results.</p>
        </section>
      </div>
      {revisit && <section className="pb-panel pb-flow"><h2>Worth another look: {revisit[0]}</h2><p>You answered {revisit[1].correct} of {revisit[1].total} questions correctly on your latest attempts in this topic.</p></section>}
    </>
  }
  return <>
    <PageIntro label={guest ? 'Guest preview · Final-year MBBS' : 'Your study space · Final-year MBBS'}
      title={guest ? 'Try LockinDoc' : studyGreeting(name, withDrCat)}
      description="Practice with purpose. Understand the reasoning." />
    <section className="pb-hero pb-study-hero">
      <div><p className="pb-eyebrow">{active ? 'Continue practice' : 'Your next study session'}</p>
        <h2>{active ? 'Pick up where you left off.' : 'Make today’s study count.'}</h2>
        <p>{active ? next[1] : 'Choose a subject, or start a mixed round in tutor mode.'}</p>
        <div className="pb-actions"><button className="pb-hero-cta" onClick={() => onPractice()}>{active ? 'Continue studying' : 'Create a test'} <ArrowRight aria-hidden="true" /></button>
          {active && <button className="pb-hero-secondary" onClick={() => onGo('Previous tests')}>View test history</button>}</div>
      </div>
      {!guest && <div className="pb-countdown"><CalendarClock aria-hidden="true" /><div><strong>{target === null ? 'Exam preparation' : target === 0 ? 'Exam day' : `${target} ${target === 1 ? 'day' : 'days'}`}</strong><span>{target === null ? 'Study at your own pace' : target === 0 ? 'Wishing you well today' : 'until your examination'}</span></div></div>}
    </section>
    <section className="pb-panel pb-overview">
      <div className="pb-section-title"><h2>Study snapshot</h2><button className="pb-link" onClick={() => onGo('Performance')}>View progress <ChevronRight aria-hidden="true" /></button></div>
      <dl className="pb-stats">
        {([[BookOpen, s.unique.size.toLocaleString(), 'Questions answered'], [Target, s.latestAccuracy === null ? '—' : `${s.latestAccuracy}%`, 'Latest accuracy'],
          [Activity, coverageLabel(s.unique.size, bankSize), 'Available bank covered'], [Flame, `${s.current} d`, 'Current streak'],
          [ClipboardList, s.completed, 'Tests completed'], [Clock, studyTime(s.seconds), 'Active answering time']] as const).map(([Icon, value, label]) =>
          <div key={label}><dt><Icon aria-hidden="true" />{label}</dt><dd>{value}</dd></div>)}
      </dl>
    </section>
    <section className="pb-recommend"><span className="pb-icon-tile"><RotateCcw aria-hidden="true" /></span><div><p className="pb-eyebrow">Recommended for you</p><h2>{next[0]}</h2><p>{next[1]}</p></div><button className="pb-button-ghost" onClick={next[2]} aria-label={next[0]}>Open <ArrowRight aria-hidden="true" /></button></section>
    <div className="pb-section-title pb-subject-heading"><h2>Question banks</h2><span className="pb-helper">{limit == null ? `${bankSize.toLocaleString()} available` : `${limit} free demo questions per module`}</span></div>
    <label className="pb-bank-search">Search banks
      <input className="pb-input" value={bankQuery} onChange={(event) => setBankQuery(event.target.value)} placeholder="Gynaecology or Gynecology" />
    </label>
    <div className="pb-subject-grid">
      {subjects.filter((name) => bankMatches(name, bankQuery)).map((name) => {
        const rows = catalog.filter((q) => q.subject === name)
        const published = meta?.find((row) => row.subject === name)?.publishedCount ?? rows.length
        const done = rows.length
          ? rows.filter((q) => s.unique.has(q.id)).length
          : Object.entries(progress.modules ?? {})
              .filter(([key]) => key === name || key.startsWith(`${name}::`))
              .reduce((sum, [, state]) => sum + Object.keys(state.latest ?? {}).length, 0)
        const total = rows.length || published
        const [Icon, bg, color] = subjectStyle[name] ?? [BookOpen, '#f3e6df', '#6e2f3c']
        const locked = !total
        return <button key={name} className="pb-subject-card" onClick={() => locked ? onGo('Plans') : onModule ? onModule(name) : onPractice({ subject: name })}>
          <span className="pb-subject-card__icon" style={{ background: bg, color }}><Icon aria-hidden="true" /></span>
          <span className="pb-subject-card__body"><strong>{name}</strong><span className="pb-subject-card__meta">{locked ? 'Not included in this preview' : `${done} of ${total} practiced`}</span>
          {!locked && <progress aria-label={`${name} coverage`} value={done} max={total} />}</span>
          {locked ? <LockKeyhole size={15} aria-hidden="true" /> : <ChevronRight size={17} aria-hidden="true" />}
        </button>
      })}
    </div>
  </>
}

export function Achievements({ progress, catalog = [] }: { progress: Progress; catalog?: CatalogItem[] }) {
  const insights = studyInsights(progress, catalog)
  const earned = { ...(progress.achievements ?? {}) }
  for (const key of Object.keys(earned)) {
    if (!key.startsWith('subject:') || !catalog.length) continue
    const subject = key.slice(8)
    const questions = catalog.filter((item) => item.subject === subject)
    if (!questions.length || !questions.every((item) => insights.unique.has(item.id))) delete earned[key]
  }
  const extra = Object.keys(earned).filter((k) => k.startsWith('subject:'))
  const exceptional = Object.keys(earned).filter((k) => k.startsWith('score:')).length
  return <><PageIntro label="Progress" title="Achievements" description="Small records of effort, consistency, and understanding." />
    {exceptional > 0 && <p className="pb-badge"><Trophy size={16} aria-hidden="true" /> {exceptional} outstanding {exceptional === 1 ? 'round' : 'rounds'}</p>}
    <div className="pb-achievements">{[...Object.keys(milestones), ...extra].map((key) => <section key={key} className="pb-panel">
      <span className="pb-icon-tile"><Trophy aria-hidden="true" /></span><h2>{milestoneName(key)}</h2>
      <p className="pb-helper">{milestones[key]?.[1] ?? 'Cover every published question in this subject.'}</p>
      <p className="pb-eyebrow">{earned[key] ? `Earned · ${studyDate(earned[key])}` : 'Upcoming'}</p>
    </section>)}</div></>
}

function bankMatches(name: string, query: string) {
  const needle = query.trim().toLowerCase().replace(/gynecology/g, 'gynaecology')
  if (!needle) return true
  return name.toLowerCase().replace(/gynecology/g, 'gynaecology').includes(needle)
}

function studyTime(seconds: number) {
  if (!seconds) return '—'
  if (seconds < 60) return '<1m'
  const minutes = Math.floor(seconds / 60)
  return minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h ${minutes % 60}m`
}
