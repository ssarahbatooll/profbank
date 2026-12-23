'use client'

import { DemoCompletionReport } from '@/components/demo/DemoCompletionReport'
import { GuestConvertCard } from '@/components/demo/GuestConvertCard'
import { MedAIExampleShowcase } from '@/components/demo/MedAIExampleShowcase'
import { AccountDevicesPanel } from '@/components/study/AccountDevicesPanel'
import { MedAIDialog } from '@/components/study/MedAIDialog'
import { ReportQuestionDialog } from '@/components/study/ReportQuestionDialog'
import type { EffectiveEntitlements } from '@/lib/demo-entitlements'
import { accuracy, topicBreakdown } from '@/lib/analytics'
import type { Progress } from '@/lib/engine'
import { ProfbankLogo } from '@/components/brand/ProfbankLogo'
import Link from 'next/link'
import { useCallback, useEffect, useMemo, useState } from 'react'

type Q = {
  id: string
  subject: string
  topic: string
  stem: string
  choices: string[]
  answer?: number
  why?: string
  ref?: string
}

type CatalogMeta = {
  subject: string
  publishedCount: number
  demoAvailable: number
  locked: boolean
}

type StudyData = {
  username: string
  role: string
  exam?: string
  plan: string
  rev: number
  progress: Progress
  bank: Q[]
  catalog: { id: string; subject: string; topic: string }[]
  entitlements?: EffectiveEntitlements
  catalogMeta?: CatalogMeta[]
  demoAttempted?: number
}

type ForumPost = { id: string; username: string; body: string; parent: string | null }
type Offer = { tier: string; first: boolean; price: number | null; link: string }

export function StudyApp({ guest: initialGuest = false }: { guest?: boolean }) {
  const [token, setToken] = useState('')
  const [guest, setGuest] = useState(initialGuest)
  const [data, setData] = useState<StudyData | null>(null)
  const [p, setP] = useState<Progress | null>(null)
  const [view, setView] = useState('Dashboard')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [tutorReview, setTutorReview] = useState<{ id: string; pick: number; ok: boolean } | null>(null)
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null)
  const [resultsIdx, setResultsIdx] = useState<number | null>(null)
  const [forum, setForum] = useState<ForumPost[]>([])
  const [offers, setOffers] = useState<Offer[] | null>(null)
  const [adminUsers, setAdminUsers] = useState<Record<string, unknown>[]>([])
  const [adminOffset, setAdminOffset] = useState(0)
  const [medaiOpen, setMedaiOpen] = useState(false)
  const [medaiQ, setMedaiQ] = useState('')
  const [medaiNudge, setMedaiNudge] = useState(false)
  const [reportQ, setReportQ] = useState<string | null>(null)

  const api = useCallback(
    async (op: string, body: Record<string, unknown> = {}) => {
      const r = await fetch('/api/study', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: 'Bearer ' + token } : {}),
        },
        body: JSON.stringify({
          ...body,
          op,
          guest: guest && !['login', 'register'].includes(op),
          progress: guest ? p : undefined,
          rev: data?.rev,
        }),
      })
      const d = await r.json()
      if (d.error) throw new Error(d.error)
      if (d.progress) {
        setData((prev) => (prev ? { ...prev, ...d, progress: d.progress, rev: d.rev } : d))
        setP(d.progress)
        if (guest) localStorage.setItem('pbDemo', JSON.stringify(d.progress))
      }
      return d
    },
    [token, guest, p, data?.rev],
  )

  const sync = useCallback(
    async (op = 'load', body: Record<string, unknown> = {}) => api(op, body) as Promise<StudyData>,
    [api],
  )

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        if (initialGuest) {
          const saved = localStorage.getItem('pbDemo')
          const prog = saved
            ? JSON.parse(saved)
            : { tests: [], notes: {}, flags: [], cards: [], tasks: [] }
          setGuest(true)
          setP(prog)
          const d = (await api('load', {})) as StudyData
          if (!cancelled) setData(d)
          return
        }
        const t = sessionStorage.getItem('pb')
        if (!t) return
        setToken(t)
        const d = (await fetch('/api/study', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t },
          body: JSON.stringify({ op: 'load' }),
        }).then((r) => r.json())) as StudyData & { error?: string }
        if (d.error) throw new Error(d.error)
        if (!cancelled) {
          setData(d)
          setP(d.progress)
        }
      } catch (e) {
        if (!cancelled) {
          sessionStorage.removeItem('pb')
          setError(e instanceof Error ? e.message : 'Load failed')
        }
      }
    })()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialGuest])

  useEffect(() => {
    const test = p?.tests[0]
    if (!test?.until || test.done) {
      setSecondsLeft(null)
      return
    }
    const tick = () => setSecondsLeft(Math.max(0, Math.ceil((test.until - Date.now()) / 1000)))
    tick()
    const id = setInterval(tick, 500)
    return () => clearInterval(id)
  }, [p?.tests])

  const question = useCallback(
    (id: string) => data?.bank.find((q) => q.id === id),
    [data?.bank],
  )

  const tests = p?.tests ?? []
  const t = tests[0]
  const active = t && !t.done
  const answers = useMemo(
    () => tests.filter((x) => x.done).flatMap((x) => x.answers),
    [tests],
  )
  const catalog = data?.catalog ?? []
  const score = (test: (typeof tests)[0]) =>
    `${test.answers.filter((a) => a.ok).length} / ${test.ids.length}`

  async function signOut() {
    if (!guest) await fetch('/api/auth/sign-out', { method: 'POST' })
    sessionStorage.removeItem('pb')
    window.location.href = '/'
  }

  async function act(op: string, id = '', b: Record<string, unknown> = {}) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      if (op === 'go') {
        setView(id)
        setResultsIdx(null)
        if (id === 'Discussion' && !guest) {
          const f = await api('forum', {})
          setForum(f.posts || [])
        }
        if (id === 'Plans') {
          if (guest) {
            setOffers([
              { tier: 'standard', first: true, price: 1000, link: '' },
              { tier: 'medai', first: true, price: 2500, link: '' },
            ])
          } else {
            const bill = await api('billing', {})
            setOffers(bill.offers || [])
          }
        }
        if (id === 'Admin' && data?.role !== 'student') {
          const a = await api('admin', { offset: adminOffset })
          setAdminUsers(a.users || [])
        }
        if (!guest) await sync('load')
        return
      }
      if (op === 'start') {
        await sync('start', {
          ...b,
          subject: b.subject === 'All' ? '' : b.subject,
          topic: b.topic === 'All' ? '' : b.topic,
          timed: b.mode === 'Timed',
        })
        setTutorReview(null)
        setView('Create test')
        return
      }
      if (op === 'pick' && p && tests[0]) {
        const test = tests[0]
        const qid = test.ids[test.answers.length]
        const d = (await sync('answer', { id: qid, pick: Number(id) })) as StudyData
        const last = d.progress.tests[0].answers.at(-1)!
        if (test.until) {
          setTutorReview(null)
          if (d.progress.tests[0].done) {
            setResultsIdx(0)
            setView('Results')
          }
        } else {
          setTutorReview(last)
          if (!last.ok && !guest && data?.entitlements?.medaiLiveRemaining) setMedaiNudge(true)
        }
        return
      }
      if (op === 'finish') {
        await sync('finish')
        if (p?.tests[0]?.done) {
          setResultsIdx(0)
          setView('Results')
        }
        return
      }
      if (op === 'results') {
        setResultsIdx(Number(id))
        setView('Results')
        return
      }
      if (op === 'toggle' || op === 'remove') {
        const key = view === 'Planner' ? 'tasks' : 'cards'
        await sync(key, { index: Number(id), remove: op === 'remove' })
        return
      }
      if (op === 'post') {
        await sync('post', { ...b, parent: id || null })
        const f = await api('forum', {})
        setForum(f.posts || [])
        return
      }
      if (op === 'block') {
        await sync('block', { uid: id, blocked: b.blocked })
        const a = await api('admin', { offset: adminOffset })
        setAdminUsers(a.users || [])
        return
      }
      if (op === 'pay') {
        if (!confirm('Verify AbhiPay settlement before activating?')) return
        await sync('pay', { ...b, uid: id })
        const a = await api('admin', { offset: adminOffset })
        setAdminUsers(a.users || [])
        return
      }
      if (op === 'delete') {
        if (!confirm('Remove post?')) return
        await sync('delete', { id })
        const f = await api('forum', {})
        setForum(f.posts || [])
        return
      }
      if (op === 'page') {
        setAdminOffset(Math.max(0, adminOffset + Number(id)))
        const a = await api('admin', { offset: Math.max(0, adminOffset + Number(id)) })
        setAdminUsers(a.users || [])
        return
      }
      if (op === 'note' || op === 'flag') {
        await sync(op, { ...b, id })
        setError(op === 'note' ? 'Note saved' : p?.flags.includes(id) ? 'Unmarked' : 'Marked')
        return
      }
      if (op === 'report') {
        await sync('report', { id, category: b.category, comment: b.comment })
        setError('Report sent. Thank you.')
        return
      }
      await sync(op, { ...b, id })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Request failed')
    } finally {
      setBusy(false)
    }
  }

  if (!data && !error) return <p className="pb-helper p-8">Loading…</p>
  if (!data)
    return (
      <p className="pb-alert p-8" role="alert">
        {error}
      </p>
    )

  const nav = [
    'Dashboard',
    'Create test',
    'Previous tests',
    'Performance',
    'Planner',
    'Flashcards',
    'Notebook',
    'Discussion',
    'Plans',
    ...(guest ? [] : ['Account']),
    ...(data.role === 'student' ? [] : ['Admin']),
  ]

  const topics = topicBreakdown(p!, (id) => question(id)?.topic)

  return (
    <div>
      <header className="pb-app-header">
        <div className="pb-app-header__inner">
          <ProfbankLogo href="/study" />
          <div className="pb-header-actions">
            {view === 'Dashboard' &&
              ['Performance', 'Create test', 'Planner', 'Plans'].map((item) => (
                <button
                  key={item}
                  type="button"
                  className="pb-header-link"
                  onClick={() => act('go', item)}
                >
                  {item}
                </button>
              ))}
            <span className="pb-helper">
              {data.username} · {data.plan}
            </span>
            <button
              type="button"
              className="pb-header-link"
              onClick={() => (guest ? (window.location.href = '/') : signOut())}
            >
              {guest ? 'Sign in' : 'Sign out'}
            </button>
          </div>
        </div>
      </header>
      <div className="pb-shell">
        {view !== 'Dashboard' && (
          <nav className="pb-nav-rail" aria-label="Study menu">
            {nav.map((item) => (
              <button
                key={item}
                type="button"
                className={view === item ? 'active' : ''}
                onClick={() => act('go', item)}
              >
                {item}
              </button>
            ))}
            <button type="button" onClick={() => (guest ? (window.location.href = '/') : signOut())}>
              {guest ? 'Sign in' : 'Sign out'}
            </button>
          </nav>
        )}
        <main className={view === 'Dashboard' ? 'pb-main pb-main--wide' : 'pb-main'}>
          {(view === 'Dashboard' || view === 'Performance') && (
            <DashboardView
              data={data}
              guest={guest}
              answers={answers}
              usedCount={data.demoAttempted ?? new Set(answers.map((a) => (a as { id?: string }).id).filter(Boolean)).size}
              catalog={catalog}
              catalogMeta={data.catalogMeta}
              ent={data.entitlements}
              tests={tests}
              topics={topics}
              active={!!active}
              showHero={view === 'Dashboard'}
              tasks={p!.tasks}
              onGo={act}
            />
          )}
          {view === 'Create test' && (
            <CreateTestView
              active={!!active}
              test={t}
              catalog={catalog}
              tutorReview={tutorReview}
              secondsLeft={secondsLeft}
              flags={p!.flags}
              question={question}
              onStart={(b) => act('start', '', b)}
              onPick={(n) => act('pick', String(n))}
              onFinish={() => act('finish')}
              onNextReview={() => {
                setTutorReview(null)
                if (p?.tests[0]?.done) {
                  setResultsIdx(0)
                  setView('Results')
                }
              }}
              onFlag={(qid) => act('flag', qid)}
              onMedai={(qid) => {
                setMedaiQ(qid)
                setMedaiOpen(true)
              }}
              onReport={guest ? undefined : (qid) => setReportQ(qid)}
            />
          )}
          {view === 'Previous tests' && (
            <div>
              {tests.map((v, i) => (
                <section key={i} className="pb-panel flex justify-between gap-2 flex-wrap">
                  <span>
                    {new Date(v.started).toLocaleDateString()} · {v.until ? 'Timed' : 'Tutor'} ·{' '}
                    {v.done ? score(v) : 'In progress'}
                  </span>
                  <span>
                    {v.done ? (
                      <button type="button" className="pb-link" onClick={() => act('results', String(i))}>
                        Review
                      </button>
                    ) : (
                      <button type="button" onClick={() => act('go', 'Create test')}>
                        Resume
                      </button>
                    )}
                  </span>
                </section>
              ))}
              {!tests.length && <p className="pb-helper">No tests yet.</p>}
            </div>
          )}
          {view === 'Results' && resultsIdx != null && tests[resultsIdx] && (
            <ResultsView
              test={tests[resultsIdx]}
              question={question}
              flags={p!.flags}
              plan={data.plan}
              onMedai={(qid) => {
                setMedaiQ(qid)
                setMedaiOpen(true)
              }}
              onNote={(id, text) => act('note', id, { text })}
              onFlag={(id) => act('flag', id)}
              onReport={guest ? undefined : (qid) => setReportQ(qid)}
            />
          )}
          {view === 'Planner' && <ListView kind="tasks" items={p!.tasks} onToggle={(i) => act('toggle', String(i))} onRemove={(i) => act('remove', String(i))} onAdd={(b) => act('tasks', '', b)} />}
          {view === 'Flashcards' && <ListView kind="cards" items={p!.cards} onToggle={(i) => act('toggle', String(i))} onRemove={(i) => act('remove', String(i))} onAdd={(b) => act('cards', '', b)} />}
          {view === 'Notebook' && <NotebookView notes={p!.notes} question={question} onSave={(id, text) => act('note', id, { text })} />}
          {view === 'Discussion' && (
            <DiscussionView guest={guest} forum={forum} staff={data.role !== 'student'} onPost={(body, parent) => act('post', parent, { text: body })} onDelete={(id) => act('delete', id)} />
          )}
          {view === 'Plans' && <PlansView guest={guest} offers={offers} onSignIn={() => (window.location.href = '/')} />}
          {view === 'Account' && !guest && <AccountDevicesPanel />}
          {view === 'Admin' && (
            <AdminView users={adminUsers} superadmin={data.role === 'superadmin'} onPage={(d) => act('page', String(d))} onBlock={(id, blocked) => act('block', id, { blocked })} onPay={(id, b) => act('pay', id, b)} />
          )}
          {guest && <MedAIExampleShowcase questionId="demo-med1-01" />}
          {guest && (data.demoAttempted ?? 0) >= (data.entitlements?.questionLimit ?? 3) && (
            <GuestConvertCard />
          )}
          {!guest && data.entitlements && !data.entitlements.paid && p && (
            <DemoCompletionReport
              progress={p}
              questionLimit={data.entitlements.questionLimit}
              medaiUsed={data.entitlements.medaiLifetimeUsed}
              medaiLimit={data.entitlements.medaiLifetimeLimit}
            />
          )}
        </main>
      </div>
      <ReportQuestionDialog
        questionId={reportQ ?? ''}
        open={!!reportQ}
        onClose={() => setReportQ(null)}
        onSubmit={async (category, comment) => {
          if (!reportQ) return
          await act('report', reportQ, { category, comment })
        }}
      />
      <MedAIDialog
        open={medaiOpen}
        plan={data.plan}
        questionId={medaiQ}
        remaining={data.entitlements?.medaiLiveRemaining ?? 0}
        entitled={
          !!data.entitlements?.medaiEnabled &&
          (data.entitlements.paid ? data.plan === 'medai' : (data.entitlements.medaiLiveRemaining ?? 0) > 0)
        }
        onClose={() => setMedaiOpen(false)}
        onAsk={(text) => api('ai', { id: medaiQ, text }).then((r) => r.reply as string)}
      />
      {medaiNudge && !guest && (
        <div className="pb-toast" onClick={() => setMedaiNudge(false)}>
          Not sure why that answer was incorrect? Try MedAI — {data.entitlements?.medaiLiveRemaining} free
          requests left.{' '}
          <button type="button" className="pb-link" onClick={() => setMedaiOpen(true)}>
            Explain with MedAI
          </button>
        </div>
      )}
      {error && (
        <div className="pb-toast" role="alert" onClick={() => setError('')}>
          {error}
        </div>
      )}
    </div>
  )
}

const SUBJECT_TONES: Record<string, { bg: string; fg: string; pct: string }> = {
  'Medicine I': { bg: '#e3f1e9', fg: '#016e5e', pct: '#016e5e' },
  'Medicine II': { bg: '#eceef7', fg: '#606a9c', pct: '#606a9c' },
  'Surgery I': { bg: '#f6ede3', fg: '#986016', pct: '#986016' },
  'Surgery II': { bg: '#e8f2eb', fg: '#407752', pct: '#407752' },
  Paediatrics: { bg: '#e5f0f5', fg: '#287393', pct: '#287393' },
  Gynaecology: { bg: '#f8ecee', fg: '#ad475a', pct: '#ad475a' },
  Obstetrics: { bg: '#f2eaf4', fg: '#895786', pct: '#895786' },
}

function subjectStats(catalog: StudyData['catalog'], answers: { id?: string }[]) {
  const used = new Set(answers.map((a) => a.id).filter(Boolean))
  const map = new Map<string, { total: number; done: number }>()
  for (const q of catalog) {
    const row = map.get(q.subject) ?? { total: 0, done: 0 }
    row.total += 1
    if (used.has(q.id)) row.done += 1
    map.set(q.subject, row)
  }
  return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]))
}

function DashboardView({
  data,
  guest,
  answers,
  usedCount,
  catalog,
  catalogMeta,
  ent,
  tests,
  topics,
  active,
  showHero,
  tasks,
  onGo,
}: {
  data: StudyData
  guest: boolean
  answers: { ok: boolean }[]
  usedCount: number
  catalog: StudyData['catalog']
  catalogMeta?: CatalogMeta[]
  ent?: EffectiveEntitlements
  tests: Progress['tests']
  topics: ReturnType<typeof topicBreakdown>
  active: boolean
  showHero: boolean
  tasks: Progress['tasks']
  onGo: (op: string, id?: string) => void
}) {
  const acc = accuracy(answers)
  type Row = { total: number; done: number; published: number; locked: boolean }
  const bySubject = new Map(subjectStats(catalog, answers as { id?: string }[]))
  const subjects: [string, Row][] = catalogMeta?.length
    ? catalogMeta.map((m) => [
        m.subject,
        {
          total: m.demoAvailable,
          done: bySubject.get(m.subject)?.done ?? 0,
          published: m.publishedCount,
          locked: m.locked,
        },
      ])
    : [...bySubject.entries()].map(([name, stat]) => [
        name,
        { ...stat, published: stat.total, locked: false },
      ])
  const totalMcqs = ent?.questionLimit ?? catalog.length
  const overallPct = totalMcqs ? Math.round((usedCount / totalMcqs) * 100) : 0
  const lastTest = tests.find((t) => !t.done) ?? tests[tests.length - 1]
  const resumeLabel = active ? 'Resume practice' : 'Start practice'

  return (
    <>
      <h1 className="pb-greeting">
        {guest ? 'Try Profbank' : `Welcome back, ${data.username}`}
      </h1>
      {!guest && ent && !ent.paid && (
        <p className="pb-eyebrow">Free demo · {usedCount} / {ent.questionLimit} questions</p>
      )}
      {!guest && ent && !ent.paid && (
        <p className="pb-helper">
          {ent.medaiLiveRemaining} / {ent.medaiLifetimeLimit} MedAI requests remaining
        </p>
      )}
      {!guest && !ent?.paid && (
        <button type="button" className="pb-button-ghost" onClick={() => onGo('go', 'Plans')}>
          Unlock full access
        </button>
      )}
      {showHero && (
        <section className="pb-hero">
          <p className="pb-eyebrow">Continue practice</p>
          <h2>{lastTest ? 'Pick up where you left off' : 'Your next study round'}</h2>
          <p>
            {data.exam
              ? `Exam target · ${data.exam}`
              : 'Tutor or timed tests from the published question bank.'}
          </p>
          <button type="button" className="pb-hero-cta" onClick={() => onGo('go', 'Create test')}>
            {resumeLabel} →
          </button>
        </section>
      )}

      <div className="pb-subject-heading">
        <h2>Your subjects</h2>
        <span className="pb-helper">
          {ent?.paid
            ? `${totalMcqs.toLocaleString()} MCQs`
            : `${totalMcqs} demo questions`}
        </span>
      </div>
      <div className="pb-subject-grid">
        {subjects.map(([name, stat]) => {
          const tone = SUBJECT_TONES[name] ?? { bg: '#e3f1e9', fg: '#016e5e', pct: '#016e5e' }
          const pct = stat.total ? Math.round((stat.done / stat.total) * 100) : 0
          const published = stat.published
          const abbr = name
            .split(/\s+/)
            .map((w) => w[0])
            .join('')
            .slice(0, 2)
            .toUpperCase()
          return (
            <button
              key={name}
              type="button"
              className="pb-subject-card"
              onClick={() => onGo('go', 'Create test')}
            >
              <span className="pb-subject-card__icon" style={{ background: tone.bg, color: tone.fg }}>
                {abbr}
              </span>
              <span className="pb-subject-card__body">
                <strong>{name}</strong>
                <div className="pb-subject-card__meta">
                  {stat.done} / {stat.total} demo{' '}
                  {published > stat.total && (
                    <span className="pb-helper"> · {published} published</span>
                  )}
                  {stat.locked && <span> · 🔒</span>}
                  <span className="pb-subject-card__pct" style={{ color: tone.pct }}>
                    {' '}
                    {pct}%
                  </span>
                </div>
                <progress value={stat.done} max={stat.total || 1} />
              </span>
              <span className="pb-helper" aria-hidden>
                ›
              </span>
            </button>
          )
        })}
      </div>

      <section className="pb-panel" style={{ marginTop: 24 }}>
        <h3>Overall progress</h3>
        <p className="pb-metric">
          <strong>{overallPct}%</strong>
          <span className="pb-helper"> · {usedCount} attempted</span>
        </p>
        <button type="button" className="pb-button-primary" onClick={() => onGo('go', 'Create test')}>
          Quick revision · Unscored
        </button>
      </section>
      <div className="pb-metrics">
        <Metric n={acc != null ? `${acc}%` : '—'} label="Accuracy on submitted answers" />
        <Metric n={`${usedCount} / ${catalog.length}`} label="Questions used" />
        <Metric n={String(tests.filter((x) => x.done).length)} label="Tests completed" />
      </div>
      <section className="pb-panel">
        <h2>Topics to revisit</h2>
        {topics.length
          ? topics.map((t) => (
              <p key={t.topic}>
                {t.topic} · {t.correct}/{t.total}
                <progress value={t.correct} max={t.total} />
              </p>
            ))
          : 'Finish a test to see your topic breakdown.'}
      </section>
      <section className="pb-panel">
        <h2>Study plan</h2>
        {tasks
          .filter((x) => !x.done)
          .slice(0, 4)
          .map((x, i) => (
            <p key={i}>
              {x.detail} · {x.text}
            </p>
          ))}
        <button type="button" className="pb-link" onClick={() => onGo('go', 'Planner')}>
          Open planner
        </button>
      </section>
    </>
  )
}

function Metric({ n, label }: { n: string; label: string }) {
  return (
    <section className="pb-panel metric">
      <strong>{n}</strong>
      <small>{label}</small>
    </section>
  )
}

function CreateTestView(props: {
  active: boolean
  test?: Progress['tests'][0]
  catalog: StudyData['catalog']
  tutorReview: { id: string; pick: number; ok: boolean } | null
  secondsLeft: number | null
  flags: string[]
  question: (id: string) => Q | undefined
  onStart: (b: Record<string, string>) => void
  onPick: (n: number) => void
  onFinish: () => void
  onNextReview: () => void
  onFlag: (id: string) => void
  onMedai: (id: string) => void
  onReport?: (id: string) => void
}) {
  if (!props.active)
    return <StartForm catalog={props.catalog} onStart={props.onStart} />
  const test = props.test!
  if (props.tutorReview && !test.until) {
    const q = props.question(props.tutorReview.id)
    return (
      <ReviewCard
        q={q}
        answer={props.tutorReview}
        flags={props.flags}
        plan=""
        onMedai={() => props.onMedai(props.tutorReview!.id)}
        onFlag={() => props.onFlag(props.tutorReview!.id)}
        onReport={props.onReport ? () => props.onReport!(props.tutorReview!.id) : undefined}
        onNote={() => {}}
        footer={
          <button type="button" className="pb-button-primary" onClick={props.onNextReview}>
            Next question
          </button>
        }
      />
    )
  }
  const q = props.question(test.ids[test.answers.length])
  if (!q) return <p>Question unavailable.</p>
  return (
    <article className="pb-panel pb-quiz">
      <p className="pb-label">
        {q.subject} / {q.topic}
      </p>
      <QuestionHeading test={test} secondsLeft={props.secondsLeft} />
      <p className="stem">{q.stem}</p>
      {q.choices.map((c, i) => (
        <button key={i} type="button" className="pb-option" onClick={() => props.onPick(i)}>
          <b>{String.fromCharCode(65 + i)}</b> {c}
        </button>
      ))}
      <button type="button" className="pb-option" onClick={() => props.onPick(-1)}>
        Omit
      </button>
      <button type="button" className="pb-helper" onClick={() => props.onFlag(q.id)}>
        {props.flags.includes(q.id) ? 'Unmark' : 'Mark for later'}
      </button>
      {props.onReport && (
        <button type="button" className="pb-button-ghost" onClick={() => props.onReport!(q.id)}>
          Report issue
        </button>
      )}
      <button type="button" className="pb-button-primary mt-4" onClick={props.onFinish}>
        End test
      </button>
    </article>
  )
}

function QuestionHeading({
  test,
  secondsLeft,
}: {
  test: Progress['tests'][0]
  secondsLeft: number | null
}) {
  return (
    <div className="flex justify-between items-baseline gap-2 flex-wrap">
      <h2>
        Question {test.answers.length + 1} of {test.ids.length}
      </h2>
      {secondsLeft != null && <p className="pb-helper font-semibold">{secondsLeft}s left</p>}
    </div>
  )
}

function StartForm({
  catalog,
  onStart,
}: {
  catalog: StudyData['catalog']
  onStart: (b: Record<string, string>) => void
}) {
  const subjects = ['All', ...new Set(catalog.map((q) => q.subject))]
  const topics = ['All', ...new Set(catalog.map((q) => q.topic))]
  return (
    <form
      className="pb-panel"
      onSubmit={(e) => {
        e.preventDefault()
        onStart(Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>)
      }}
    >
      <h2>Create test</h2>
      <label>
        Mode
        <select name="mode" defaultValue="Tutor">
          <option>Tutor</option>
          <option>Timed</option>
        </select>
      </label>
      <label>
        Pool
        <select name="pool" defaultValue="All">
          {['All', 'Unused', 'Incorrect', 'Marked'].map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      </label>
      <label>
        Subject
        <select name="subject" defaultValue="All">
          {subjects.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <label>
        Topic
        <select name="topic" defaultValue="All">
          {topics.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <label>
        Questions
        <input type="number" name="count" min={1} max={40} defaultValue={5} />
      </label>
      <button type="submit" className="pb-button-primary">
        Begin test
      </button>
    </form>
  )
}

function ReviewCard({
  q,
  answer,
  flags,
  plan,
  onMedai,
  onFlag,
  onNote,
  onReport,
  footer,
}: {
  q?: Q
  answer: { id?: string; pick: number; ok: boolean }
  flags: string[]
  plan: string
  onMedai: () => void
  onFlag: () => void
  onNote: (text: string) => void
  onReport?: () => void
  footer?: React.ReactNode
}) {
  if (!q || q.answer === undefined) return <p>Review unavailable.</p>
  const id = answer.id || q.id
  return (
    <article className="pb-panel pb-quiz">
      <h2>{answer.ok ? 'Correct' : answer.pick < 0 ? 'Omitted' : 'Review this one'}</h2>
      <p className="pb-label">
        {q.topic} · {q.id}
      </p>
      <p className="stem">{q.stem}</p>
      <p>Your answer · {answer.pick >= 0 ? q.choices[answer.pick] : 'Omitted'}</p>
      <div className="pb-explain">
        <strong>Answer · {q.choices[q.answer]}</strong>
        {q.why && <p>{q.why}</p>}
        {q.ref && <small>{q.ref}</small>}
      </div>
      {q.why && (
        <button type="button" className="pb-button-ghost" onClick={onMedai}>
          Need MedAI help?
        </button>
      )}
      <button type="button" className="pb-button-ghost" onClick={onFlag}>
        {flags.includes(id) ? 'Unmark' : 'Mark for later'}
      </button>
      {onReport && (
        <button type="button" className="pb-button-ghost" onClick={onReport}>
          Report issue
        </button>
      )}
      {footer}
    </article>
  )
}

function ResultsView({
  test,
  question,
  flags,
  plan,
  onMedai,
  onNote,
  onFlag,
  onReport,
}: {
  test: Progress['tests'][0]
  question: (id: string) => Q | undefined
  flags: string[]
  plan: string
  onMedai: (id: string) => void
  onNote: (id: string, text: string) => void
  onFlag: (id: string) => void
  onReport?: (id: string) => void
}) {
  const omitted = test.ids.length - test.answers.filter((a) => a.pick >= 0).length
  return (
    <>
      <h1>
        Score · {test.answers.filter((a) => a.ok).length} / {test.ids.length}
      </h1>
                <p className="pb-helper">{omitted} omitted</p>
      {test.answers.map((a, i) => (
        <ReviewCard
          key={i}
          q={question(a.id)}
          answer={a}
          flags={flags}
          plan={plan}
          onMedai={() => onMedai(a.id)}
          onFlag={() => onFlag(a.id)}
          onReport={onReport ? () => onReport(a.id) : undefined}
          onNote={(t) => onNote(a.id, t)}
        />
      ))}
    </>
  )
}

function ListView({
  kind,
  items,
  onAdd,
  onToggle,
  onRemove,
}: {
  kind: 'tasks' | 'cards'
  items: { text: string; detail: string; done: boolean }[]
  onAdd: (b: Record<string, string>) => void
  onToggle: (i: number) => void
  onRemove: (i: number) => void
}) {
  const cards = kind === 'cards'
  return (
    <>
      <form
        className="pb-panel"
        onSubmit={(e) => {
          e.preventDefault()
          onAdd(Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>)
          e.currentTarget.reset()
        }}
      >
        <label>
          {cards ? 'Front' : 'Study task'}
          <input name="text" required />
        </label>
        <label>
          {cards ? 'Back' : 'Due date'}
          <input name="detail" required type={cards ? 'text' : 'date'} />
        </label>
        <button type="submit" className="pb-button-primary">
          Add
        </button>
      </form>
      {items.map((x, i) => (
        <section key={i} className="pb-panel">
          {x.done ? '✓ ' : ''}
          {x.text}
          {cards ? (
            <details>
              <summary>Reveal</summary>
              {x.detail}
            </details>
          ) : (
            <p>{x.detail}</p>
          )}
          <button type="button" onClick={() => onToggle(i)}>
            {x.done ? 'Reopen' : cards ? 'Learned' : 'Done'}
          </button>
          <button type="button" onClick={() => onRemove(i)}>
            Remove
          </button>
        </section>
      ))}
    </>
  )
}

function NotebookView({
  notes,
  question,
  onSave,
}: {
  notes: Record<string, string>
  question: (id: string) => Q | undefined
  onSave: (id: string, text: string) => void
}) {
  const entries = Object.entries(notes).filter(([, s]) => s)
  if (!entries.length) return <p className="pb-helper">Save a note when reviewing an answer.</p>
  return entries.map(([id, text]) => (
    <section key={id} className="pb-panel">
      <p>{question(id)?.stem || id}</p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          onSave(id, new FormData(e.currentTarget).get('text') as string)
        }}
      >
        <textarea name="text" defaultValue={text} />
        <button type="submit">Save note</button>
      </form>
    </section>
  ))
}

function DiscussionView({
  guest,
  forum,
  staff,
  onPost,
  onDelete,
}: {
  guest: boolean
  forum: ForumPost[]
  staff: boolean
  onPost: (body: string, parent: string) => void
  onDelete: (id: string) => void
}) {
  const [text, setText] = useState('')
  if (guest) return <p className="pb-helper">Sign in to discuss questions.</p>
  return (
    <>
      <form
        className="pb-panel"
        onSubmit={(e) => {
          e.preventDefault()
          onPost(text, '')
          setText('')
        }}
      >
        <label>
          Ask the group · no patient details
          <input value={text} onChange={(e) => setText(e.target.value)} required />
        </label>
        <button type="submit">Post</button>
      </form>
      {forum
        .filter((x) => !x.parent)
        .map((x) => (
          <section key={x.id} className="pb-panel">
            <p>
              <b>{x.username}</b> · {x.body}
            </p>
            {staff && (
              <button type="button" onClick={() => onDelete(x.id)}>
                Remove
              </button>
            )}
            {forum
              .filter((y) => y.parent === x.id)
              .map((y) => (
                <p key={y.id} className="ml-4">
                  <b>{y.username}</b> · {y.body}
                </p>
              ))}
          </section>
        ))}
    </>
  )
}

function PlansView({
  guest,
  offers,
  onSignIn,
}: {
  guest: boolean
  offers: Offer[] | null
  onSignIn: () => void
}) {
  if (!offers) return <p className="pb-helper">Loading plans…</p>
  return (
    <>
      <p className="pb-helper">First month introductory pricing. Your demo progress is kept after upgrade.</p>
      {offers.map((x) => (
        <section
          key={x.tier}
          className="pb-panel"
          style={x.tier === 'medai' ? { borderTop: '4px solid #006857' } : undefined}
        >
          {x.tier === 'medai' && <p className="pb-eyebrow">Includes MedAI</p>}
          <h2 className="pb-auth-title">{x.tier === 'standard' ? 'Profbank' : 'Profbank + MedAI'}</h2>
          <p>
            {x.price ? `Rs. ${x.price.toLocaleString()}${x.first ? ' · first month' : ' · renewal'}` : 'Renewal price pending'}
          </p>
          <p className="pb-helper">
            {x.tier === 'medai'
              ? 'Question-specific MedAI with configured monthly allowance.'
              : 'Full published MCQ bank and study tools.'}
          </p>
          {x.price && x.link?.startsWith('https://') ? (
            <a className="pb-button-primary" href={x.link} target="_blank" rel="noopener noreferrer">
              Pay via AbhiPay
            </a>
          ) : guest ? (
            <button type="button" className="pb-button-primary" onClick={onSignIn}>
              Create free account
            </button>
          ) : (
            <button
              type="button"
              className="pb-button-primary"
              onClick={async () => {
                const r = await fetch('/api/payments/create-order', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ tier: x.tier }),
                }).then((res) => res.json())
                alert(r.message || r.error || (r.sandbox ? 'Sandbox order created.' : 'OK'))
              }}
            >
              {x.tier === 'medai' ? 'Unlock Profbank + MedAI' : 'Unlock Profbank'}
            </button>
          )}
        </section>
      ))}
      <p className="pb-helper">
        <Link href="/pricing" className="pb-link">
          Compare plans on pricing page
        </Link>
      </p>
    </>
  )
}

function AdminView({
  users,
  superadmin,
  onPage,
  onBlock,
  onPay,
}: {
  users: Record<string, unknown>[]
  superadmin: boolean
  onPage: (d: number) => void
  onBlock: (id: string, blocked: boolean) => void
  onPay: (id: string, b: Record<string, string>) => void
}) {
  return (
    <>
      <button type="button" onClick={() => onPage(-50)}>
        Previous
      </button>
      <button type="button" onClick={() => onPage(50)}>
        Next
      </button>
      {users.map((u) => {
        const id = String(u.id)
        const blocked = Boolean(u.blocked)
        return (
          <section key={id} className="pb-panel">
            <b>{String(u.username)}</b> · {String(u.college)} · {String(u.plan)}
            <p>Expiry · {String(u.expires || '—')}</p>
            {u.role === 'student' && (
              <button type="button" onClick={() => onBlock(id, !blocked)}>
                {blocked ? 'Enable' : 'Suspend'}
              </button>
            )}
            {superadmin && u.role === 'student' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  const fd = new FormData(e.currentTarget)
                  onPay(id, Object.fromEntries(fd) as Record<string, string>)
                }}
              >
                <input name="txn" placeholder="Transaction ID" required />
                <input name="amount" type="number" placeholder="PKR" required />
                <select name="tier" defaultValue="standard">
                  <option value="standard">standard</option>
                  <option value="medai">medai</option>
                </select>
                <button type="submit">Activate month</button>
              </form>
            )}
          </section>
        )
      })}
    </>
  )
}