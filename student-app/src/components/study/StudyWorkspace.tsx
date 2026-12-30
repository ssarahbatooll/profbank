'use client'

import { ArrowRight, Check, History, LogOut, RefreshCw, Sparkles, X } from 'lucide-react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useLockinDocSessionRefresh } from '@/hooks/useLockinDocSessionRefresh'
import { isSessionErrorCode, SESSION_REVOKED_MESSAGE } from '@/lib/session-codes'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { LockinDocLogo } from '@/components/brand/LockinDocLogo'
import { DemoCompletionReport } from '@/components/demo/DemoCompletionReport'
import { GuestConvertCard } from '@/components/demo/GuestConvertCard'
import { MedAIExampleShowcase } from '@/components/demo/MedAIExampleShowcase'
import { fresh, testSize, type Answer, type Progress } from '@/lib/engine'
import type { EffectiveEntitlements } from '@/lib/demo-entitlements'
import { milestoneName, studyDate, type CatalogItem } from '@/lib/study-insights'
import { AccountChangePassword } from './AccountChangePassword'
import { AccountDevicesPanel } from './AccountDevicesPanel'
import { ReportQuestionDialog } from './ReportQuestionDialog'
import { ModuleResults, PracticeSetup, TestResults, type PracticeFilters, type Question } from './Practice'
import { PracticeHub } from './PracticeHub'
import { TopicPicker, TopicRail } from './TopicPractice'
import { ThemeToggle } from './ThemeToggle'
import type { HighlightSpan } from '@/lib/engine'
import { QuestionWorkspace } from './QuestionWorkspace'
import { mergeQuestions } from '@/lib/review-payload'
import { nearbyIds, rememberQuestions } from '@/lib/question-cache'
import type { ModuleState, PublicQuestion } from '@/lib/module-practice'
import { firstUnansweredIndex } from '@/lib/results-insights'
import { plainText } from '@/lib/rich-content'
import { Dialog } from '@/components/ui/Dialog'
import { latestByQuestion } from '@/lib/module-practice'
import { clearStudyPlace, readStudyPlace, writeStudyPlace } from '@/lib/study-place'
import {
  Achievements,
  EmptyState,
  PageIntro,
  progressViews,
  savedViews,
  StudyNav,
  StudyOverview,
  StudySectionTabs,
  StudySkeleton,
} from './StudyDesign'
import { Bookmarks, Community, Notebook, StudyList, type ForumPost, type Offer } from './StudyTools'

type Data = {
  username: string; email?: string; fullName?: string; college?: string; role: string; exam?: string; plan: string; expires?: string | null;
  rev: number; progress: Progress; bank: Question[]; catalog: CatalogItem[]; catalogCount?: number; demoAttempted?: number;
  entitlements?: EffectiveEntitlements
  catalogMeta?: { subject: string; publishedCount: number; demoAvailable?: number; locked?: boolean }[]
  medaiMonthlyRemaining?: number
  communityUnread?: number
  communityAdmin?: boolean
}
type Result = Partial<Data> & {
  error?: string
  reply?: string
  medaiRemaining?: number
  offers?: Offer[]
  posts?: ForumPost[]
  communityUnread?: number
  profileComplete?: boolean
  review?: Question | null
  question?: PublicQuestion | null
  nextQuestion?: PublicQuestion | null
  questions?: PublicQuestion[]
  attempt?: Answer | null
  module?: ModuleState & { subject: string; topic?: string }
}
const views = [
  'Dashboard',
  'Create test',
  'Performance',
  'Previous tests',
  'Achievements',
  'Planner',
  'Bookmarks',
  'Notebook',
  'Flashcards',
  'Discussion',
  'Account',
]
const guestViews = ['Dashboard', 'Create test', 'Performance', 'Previous tests']
const MedAIDialog = dynamic(() => import('./MedAIDialog').then((mod) => mod.MedAIDialog), { ssr: false })

function readGuest(): Progress {
  try {
    const stored = JSON.parse(localStorage.getItem('pbDemo') ?? 'null')
    return Array.isArray(stored?.tests) ? stored : fresh()
  } catch { return fresh() }
}

export function StudyWorkspace({ guest = false }: { guest?: boolean }) {
  const [data, setData] = useState<Data | null>(null)
  const state = useRef<Data | null>(null)
  const pending = useRef(false)
  const [view, setView] = useState('Dashboard')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [needsSignIn, setNeedsSignIn] = useState(false)
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'retry' | 'error'>('idle')
  const [filters, setFilters] = useState<PracticeFilters>({})
  const [filterVersion, setFilterVersion] = useState(0)
  const [review, setReview] = useState<Answer | null>(null)
  const [reviewQuestion, setReviewQuestion] = useState<Question | null>(null)
  const [moduleSubject, setModuleSubject] = useState('')
  const [moduleTopic, setModuleTopic] = useState('')
  const [moduleView, setModuleView] = useState<(ModuleState & { subject: string }) | null>(null)
  const [moduleQuestion, setModuleQuestion] = useState<PublicQuestion | null>(null)
  const [results, setResults] = useState<{ started: number; celebrate: boolean; loading?: boolean } | null>(null)
  const [moduleResults, setModuleResults] = useState<{ subject: string; topic: string; loading: boolean } | null>(null)
  const [seconds, setSeconds] = useState<number | null>(null)
  const [posts, setPosts] = useState<ForumPost[]>([])
  const [offers, setOffers] = useState<Offer[] | null>(null)
  const [sectionLoading, setSectionLoading] = useState(false)
  const [medaiOpen, setMedaiOpen] = useState(false)
  const [chatQuestion, setChatQuestion] = useState<Question | null>(null)
  const [navOpen, setNavOpen] = useState(true)
  const [report, setReport] = useState<string | null>(null)
  const main = useRef<HTMLElement>(null)
  const focusNext = useRef(false)
  const questionCache = useRef(new Map<string, PublicQuestion>())
  const moduleAbort = useRef<AbortController | null>(null)
  const catalogReady = useRef(false)
  const moduleIndex = useRef(0)
  const answerMutation = useRef<string | null>(null)
  const placeRestored = useRef(false)
  const restoringPlace = useRef(false)
  const [placeReady, setPlaceReady] = useState(false)
  const [pendingSwitch, setPendingSwitch] = useState<null | { kind: 'revision' | 'custom' | 'builder'; pool?: string; subject?: string }>(null)

  const request = useCallback(async (op: string, fields: Record<string, unknown> = {}, signal?: AbortSignal, retried = false): Promise<Result> => {
    const current = state.current
    let response: Response
    try {
      response = await fetch('/api/study', {
        method: 'POST',
        credentials: guest ? 'same-origin' : 'include',
        headers: { 'Content-Type': 'application/json' },
        signal,
        body: JSON.stringify({
          ...fields,
          op,
          guest,
          haveCatalog: catalogReady.current,
          ...(guest ? { progress: current?.progress ?? readGuest() } : { rev: current?.rev }),
        }),
      })
    } catch (reason) {
      if (reason instanceof DOMException && reason.name === 'AbortError') throw reason
      throw new Error('Your connection was interrupted. Check your connection and try again.')
    }
    const payload: Result = await response.json().catch(() => ({}))
    if (!response.ok || payload.error) {
      const code = (payload as { code?: string }).code
      if (code === 'SESSION_REVOKED' || isSessionErrorCode(code)) {
        setNeedsSignIn(true)
        throw new Error(payload.error ?? SESSION_REVOKED_MESSAGE)
      }
      if (response.status === 503 || code === 'SERVICE_UNAVAILABLE') {
        if (!retried) {
          await new Promise((resolve) => window.setTimeout(resolve, 250))
          return request(op, fields, signal, true)
        }
        throw new Error(payload.error || 'Connection interrupted — retrying may help.')
      }
      if (response.status === 401 || response.status === 403) {
        setNeedsSignIn(response.status === 401)
        throw new Error(payload.error || 'This account cannot open that study data. Sign in again or ask the owner for access.')
      }
      if (response.status >= 500) throw new Error(payload.error || 'The study service could not load this request. Your place is unchanged. Try again.')
      throw new Error(payload.error || 'LockinDoc could not complete this request. Try again.')
    }
    if (payload.profileComplete === false) {
      window.location.replace('/complete-profile')
      return payload
    }
    const progress = payload.progress ?? current?.progress
    if (progress) {
      const activeTest = progress.tests[0]
      const serverDeadline = (payload as { serverDeadlineMs?: number }).serverDeadlineMs
      if (activeTest && serverDeadline && activeTest.until) {
        activeTest.until = serverDeadline
      }
      progress.modules = { ...(current?.progress.modules ?? {}), ...(progress.modules ?? {}) }
      if (payload.module) {
        const key = payload.module.topic ? `${payload.module.subject}::${payload.module.topic}` : payload.module.subject
        progress.modules = { ...(progress.modules ?? {}), [key]: payload.module }
      }
      rememberQuestions(questionCache.current, [
        ...(payload.bank ?? []),
        payload.question,
        payload.nextQuestion,
        payload.review,
        ...(payload.questions ?? []),
      ])
      const latestState = state.current
      const next = {
        ...current,
        ...payload,
        rev: payload.rev ?? latestState?.rev ?? current?.rev ?? 0,
        progress,
        catalog: payload.catalog?.length ? payload.catalog : (latestState?.catalog?.length ? latestState.catalog : (current?.catalog ?? [])),
        bank: mergeQuestions(latestState?.bank ?? current?.bank, [
          ...(payload.bank ?? []),
          payload.question,
          payload.nextQuestion,
          payload.review,
          ...(payload.questions ?? []),
        ]),
      } as Data
      if (next.catalog.length) catalogReady.current = true
      state.current = next
      setData(next)
      const staleGoto = op === 'module_goto' && payload.module && payload.module.index !== moduleIndex.current
      if (payload.module && !staleGoto) {
        moduleIndex.current = payload.module.index
        setModuleView(payload.module)
      }
      if (payload.question && !staleGoto) setModuleQuestion(payload.question)
      if (op.startsWith('module_') && !staleGoto) {
        if (payload.review && payload.attempt) {
          setReview({ id: payload.attempt.id, pick: payload.attempt.pick, ok: payload.attempt.ok })
          setReviewQuestion(payload.review as Question)
        } else if (op !== 'module_goto' && op !== 'module_open') {
          setReview(null)
          setReviewQuestion(null)
        } else if (payload.question && payload.module?.latest[payload.question.id] && payload.review) {
          setReview({
            id: payload.question.id,
            pick: payload.module.latest[payload.question.id].pick,
            ok: payload.module.latest[payload.question.id].ok,
          })
          setReviewQuestion(payload.review as Question)
        } else {
          setReview(null)
          setReviewQuestion(null)
        }
      } else if (payload.review) {
        setReviewQuestion(payload.review as Question)
      }
      if (guest) {
        try { localStorage.setItem('pbDemo', JSON.stringify(next.progress)) }
        catch { setNotice('This browser could not save demo progress for your next visit.') }
      }
    }
    return payload
  }, [guest])

  const handleError = (reason: unknown) => setError(reason instanceof Error ? reason.message : 'Something went wrong. Try again.')
  const ensureCatalog = useCallback(async () => {
    if (state.current?.catalog.length) return
    try {
      const result = await request('catalog')
      if (result.catalog?.length && state.current) {
        const next = { ...state.current, catalog: result.catalog }
        state.current = next
        setData(next)
        catalogReady.current = true
      }
    } catch {
      /* dashboard can render from module summaries */
    }
  }, [request])
  const reload = useCallback(async () => {
    setError('')
    try {
      await request('load')
      void ensureCatalog()
    } catch (reason) { handleError(reason) }
  }, [request, ensureCatalog])
  useEffect(() => { void reload() }, [reload])
  useEffect(() => {
    if (!data || placeRestored.current) return
    placeRestored.current = true
    const place = readStudyPlace()
    if (place && place.view !== 'Dashboard') {
      restoringPlace.current = true
      if (place.view === 'Module' && place.moduleSubject) {
        void ensureCatalog()
        if (place.moduleTopic) void openTopic(place.moduleSubject, place.moduleTopic)
        else void openModule(place.moduleSubject)
      } else if ((place.view === 'Custom test' || place.view === 'Revision') && data.progress.tests[0] && !data.progress.tests[0].done) {
        go(place.view)
      } else if (place.view === 'Results') {
        const finished = (place.resultsStarted
          ? data.progress.tests.find((item) => item.started === place.resultsStarted && item.done)
          : undefined)
          ?? data.progress.tests.find((item) => item.done && item.answers.length)
          ?? data.progress.tests.find((item) => item.done)
        if (finished) setResults({ started: finished.started, celebrate: false, loading: true })
        go('Results')
      } else if (place.view === 'Module results' && place.moduleSubject && place.moduleTopic) {
        void ensureCatalog()
        setModuleSubject(place.moduleSubject)
        setModuleTopic(place.moduleTopic)
        setModuleResults({ subject: place.moduleSubject, topic: place.moduleTopic, loading: true })
        go('Module results')
        const key = `${place.moduleSubject}::${place.moduleTopic}`
        const mod = data.progress.modules?.[key]
        const attempted = mod?.ids.filter((id) => mod.latest[id]) ?? []
        void (async () => {
          for (let i = 0; i < attempted.length; i += 20) {
            try {
              await request('review', { ids: attempted.slice(i, i + 20), subject: place.moduleSubject, topic: place.moduleTopic })
            } catch {
              /* scores still show if an explanation batch fails */
            }
          }
          setModuleResults((current) => current ? { ...current, loading: false } : current)
        })()
      } else {
        go(place.view)
      }
    }
    setPlaceReady(true)
  }, [data])
  useEffect(() => {
    if (!data || !placeReady) return
    if (restoringPlace.current) {
      if (view === 'Dashboard') return
      restoringPlace.current = false
    }
    writeStudyPlace({
      view,
      moduleSubject: moduleSubject || undefined,
      moduleTopic: moduleTopic || undefined,
      moduleIndex: moduleView?.index,
      resultsStarted: results?.started,
    })
  }, [data, placeReady, view, moduleSubject, moduleTopic, moduleView?.index, results?.started])
  useLockinDocSessionRefresh(guest, (message) => {
    setNeedsSignIn(true)
    setError(message)
  })
  const test = data?.progress.tests[0]
  const active = !!test && !test.done
  const reviewingTutor = !!review && !!test && !test.until
  const solvingQuestions =
    (view === 'Module' && !!moduleTopic && !!moduleView) ||
    ((view === 'Custom test' || view === 'Revision') && (active || reviewingTutor))
  useEffect(() => {
    setNavOpen(!solvingQuestions)
  }, [solvingQuestions])
  const deadline = active ? test.until : 0
  useEffect(() => {
    if (!deadline) { setSeconds(null); return }
    const tick = () => setSeconds(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)))
    tick()
    const interval = window.setInterval(tick, 500)
    return () => window.clearInterval(interval)
  }, [deadline])
  const questionId = test?.ids[test.answers.length]
  useEffect(() => {
    if (view !== 'Results') return
    const finished = (results && state.current?.progress.tests.find((item) => item.started === results.started))
      ?? state.current?.progress.tests.find((item) => item.done)
    if (!finished) return
    const missing = finished.answers
      .map((answer) => answer.id)
      .filter((id) => {
        const item = state.current?.bank.find((q) => q.id === id)
        return !item || item.answer === undefined
      })
    if (!missing.length) {
      setResults((current) => current?.loading ? { ...current, loading: false } : current)
      return
    }
    void request('review', { ids: missing }).catch(() => null).finally(() => {
      setResults((current) => current?.loading ? { ...current, loading: false } : current)
    })
  }, [view, results, data?.bank, request])
  useEffect(() => {
    if (view !== 'Module results' || !moduleResults) return
    const key = moduleResults.topic ? `${moduleResults.subject}::${moduleResults.topic}` : moduleResults.subject
    const mod = state.current?.progress.modules?.[key]
    if (!mod) return
    const missing = mod.ids.filter((id) => {
      if (!mod.latest[id]) return false
      const item = state.current?.bank.find((q) => q.id === id)
      return !item || item.answer === undefined
    })
    if (!missing.length) {
      setModuleResults((current) => current?.loading ? { ...current, loading: false } : current)
      return
    }
    void (async () => {
      for (let i = 0; i < missing.length; i += 20) {
        try {
          await request('review', { ids: missing.slice(i, i + 20), subject: moduleResults.subject, topic: moduleResults.topic })
        } catch {
          /* scores still show if an explanation batch fails */
        }
      }
      setModuleResults((current) => current?.loading ? { ...current, loading: false } : current)
    })()
  }, [view, moduleResults, data?.bank, data?.progress.modules, request])
  useEffect(() => {
    if (!focusNext.current) return
    focusNext.current = false
    main.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [view, review, questionId, results, filterVersion])
  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 4500)
    return () => window.clearTimeout(timer)
  }, [notice])
  const indexed = useMemo(() => new Map((data?.bank ?? []).map((q) => [q.id, q])), [data?.bank])
  const question = (id: string) => indexed.get(id)
  useEffect(() => {
    if (!questionId || indexed.has(questionId)) return
    void request('questions', { ids: [questionId] }).catch(() => null)
  }, [questionId, indexed, request])
  useEffect(() => {
    answerMutation.current = null
  }, [moduleView?.index, questionId])

  async function mutate(op: string, fields: Record<string, unknown> = {}, message?: string, done?: (result: Result) => void) {
    if (pending.current && op.startsWith('module_')) {
      const started = Date.now()
      while (pending.current && Date.now() - started < 15000) {
        await new Promise((resolve) => window.setTimeout(resolve, 40))
      }
    }
    if (pending.current) return false
    pending.current = true
    setBusy(true)
    setError('')
    const before = state.current?.progress.achievements ?? {}
    try {
      const result = await request(op, fields)
      done?.(result)
      const earned = Object.keys(result.progress?.achievements ?? {}).find((key) => !before[key] && !key.startsWith('score:'))
      if (earned) setNotice(`Achievement earned: ${milestoneName(earned)}.`)
      else if (message) setNotice(message)
      return true
    } catch (reason) {
      if (op === 'answer') {
        const message = reason instanceof Error ? reason.message : ''
        setSaveState(/connection|unavailable|retry/i.test(message) ? 'retry' : 'error')
      }
      handleError(reason)
      return false
    }
    finally { pending.current = false; setBusy(false) }
  }

  async function loadSection(next: string) {
    if (next === 'Bookmarks' || next === 'Notebook') {
      const ids = next === 'Bookmarks' ? state.current?.progress.flags ?? [] : Object.keys(state.current?.progress.notes ?? {})
      if (ids.length) await request('questions', { ids }).catch(() => null)
      return
    }
    if (next === 'Custom test' || next === 'Revision' || next === 'Performance' || next === 'Create test' || next === 'Module') {
      void ensureCatalog()
    }
    if (next !== 'Discussion' && next !== 'Plans') return
    if (guest && next === 'Plans') {
      setOffers([{ tier: 'standard', first: true, price: 1000, link: '' }, { tier: 'medai', first: true, price: 2500, link: '' }])
      return
    }
    setSectionLoading(true)
    if (next === 'Plans') setOffers(null)
    try {
      const result = await request(next === 'Discussion' ? 'forum' : 'billing')
      if (next === 'Discussion') {
        setPosts(result.posts ?? [])
        setData((current) => current ? { ...current, communityUnread: 0 } : current)
      }
      else setOffers(result.offers ?? [])
    } catch (reason) {
      if (next === 'Plans') setOffers([])
      handleError(reason)
    } finally { setSectionLoading(false) }
  }
  function go(next: string) {
    focusNext.current = next !== view
    setView(next)
    setError('')
    void loadSection(next)
  }
  function revisionCount(pool: string, subject?: string) {
    const current = state.current
    if (!current) return 0
    const latest = latestByQuestion(current.progress)
    return current.catalog.filter((item) => {
      if (subject && item.subject !== subject) return false
      const status = latest.get(item.id)
      if (pool === 'Incorrect') return status?.ok === false && !status.skipped
      if (pool === 'Skipped') return !!status?.skipped
      if (pool === 'Marked') return current.progress.flags.includes(item.id)
      if (pool === 'Attempted') return latest.has(item.id)
      if (pool === 'Unused' || pool === 'Unattempted') return !latest.has(item.id)
      return true
    }).length
  }
  function practice(next: PracticeFilters = {}) {
    const unfinished = state.current?.progress.tests[0]
    if (next.pool) {
      const count = revisionCount(next.pool, next.subject)
      if (!count) {
        setNotice(next.subject ? `No ${next.pool.toLowerCase()} questions in ${next.subject} yet.` : `No ${next.pool.toLowerCase()} questions yet.`)
        go('Create test')
        return
      }
      if (unfinished && !unfinished.done) {
        setPendingSwitch({ kind: 'revision', pool: next.pool, subject: next.subject })
        return
      }
      void startRevision(next.pool, next.subject)
      return
    }
    if (unfinished && !unfinished.done && !next.subject) {
      go('Custom test')
      return
    }
    if (unfinished && !unfinished.done && next.subject) {
      setPendingSwitch({ kind: 'custom', subject: next.subject })
      return
    }
    setFilters(next)
    setFilterVersion((version) => version + 1)
    focusNext.current = true
    go(next.subject ? 'Custom test' : 'Create test')
  }
  async function startRevision(pool: string, subject?: string) {
    const started = await mutate('start', { pool, subject, count: 'all', timed: false }, undefined, () => {
      focusNext.current = true
      setReview(null)
      setReviewQuestion(null)
      go('Custom test')
    })
    if (!started) go('Create test')
  }
  async function saveAndSwitch() {
    const pending = pendingSwitch
    setPendingSwitch(null)
    if (!pending) return
    const finished = await mutate('finish', {})
    if (!finished) return
    if (pending.kind === 'revision' && pending.pool) {
      await startRevision(pending.pool, pending.subject)
      return
    }
    setFilters(pending.subject ? { subject: pending.subject } : {})
    setFilterVersion((version) => version + 1)
    go('Custom test')
  }
  async function prefetchModule(subject: string, ids: string[], index: number) {
    const missing = nearbyIds(ids, index).filter((id) => !questionCache.current.has(id))
    if (!missing.length) return
    try {
      const result = await request('questions', { ids: missing, subject }, moduleAbort.current?.signal)
      rememberQuestions(questionCache.current, result.questions ?? [])
    } catch {
      /* prefetch is best-effort */
    }
  }
  function moduleKey(subject: string, topic: string) {
    return topic ? `${subject}::${topic}` : subject
  }
  function showCachedQuestion(subject: string, index: number) {
    const current = state.current
    const key = moduleKey(subject, moduleTopic)
    const moduleState = current?.progress.modules?.[key] ?? moduleView
    if (!moduleState) return false
    const id = moduleState.ids[index]
    const cached = id ? questionCache.current.get(id) : undefined
    if (!cached) return false
    const nextModule = { ...moduleState, subject, index }
    moduleIndex.current = index
    setModuleView(nextModule)
    setModuleQuestion(cached)
    const latest = moduleState.latest[id]
    if (latest && cached.answer !== undefined) {
      setReview({ id, pick: latest.pick, ok: latest.ok })
      setReviewQuestion(cached as Question)
    } else if (latest) {
      setReview({ id, pick: latest.pick, ok: latest.ok })
      setReviewQuestion(null)
      void retryReview(id)
    } else {
      setReview(null)
      setReviewQuestion(null)
    }
    void request('module_goto', { subject, topic: moduleTopic, index }, moduleAbort.current?.signal).catch(() => null)
    void prefetchModule(subject, moduleState.ids, index)
    return true
  }
  async function openModule(subject: string, _restart = false) {
    moduleAbort.current?.abort()
    moduleAbort.current = new AbortController()
    setModuleSubject(subject)
    setModuleTopic('')
    setModuleView(null)
    setModuleQuestion(null)
    go('Module')
    void ensureCatalog()
  }
  function resetTopic(subject: string, topic: string) {
    void openTopic(subject, topic, true)
  }
  async function openTopic(subject: string, topic: string, restart = false) {
    moduleAbort.current?.abort()
    moduleAbort.current = new AbortController()
    setModuleSubject(subject)
    setModuleTopic(topic)
    setModuleView(null)
    setModuleQuestion(null)
    go('Module')
    const key = moduleKey(subject, topic)
    const opened = await mutate('module_open', { subject, topic, restart })
    if (opened && state.current?.progress.modules?.[key]) {
      const mod = state.current.progress.modules[key]
      void prefetchModule(subject, mod.ids, mod.index)
    }
  }
  function gotoModule(index: number) {
    if (showCachedQuestion(moduleSubject, index)) return
    void mutate('module_goto', { subject: moduleSubject, topic: moduleTopic, index }).then(() => {
      const mod = state.current?.progress.modules?.[moduleKey(moduleSubject, moduleTopic)]
      if (mod) void prefetchModule(moduleSubject, mod.ids, mod.index)
    })
  }
  async function retryReview(id: string) {
    const result = await request('review', { id })
    const review = result.review as Question | undefined
    if (review?.id === id) setReviewQuestion(review)
  }
  function openResults(started: number, celebrate: boolean) {
    setResults({ started, celebrate, loading: true })
    go('Results')
    const finished = state.current?.progress.tests.find((item) => item.started === started)
    const ids = finished?.answers.map((answer) => answer.id) ?? []
    if (!ids.length) {
      setResults((current) => current?.loading ? { ...current, loading: false } : current)
      return
    }
    void request('review', { ids }).catch(() => null).finally(() => {
      setResults((current) => current?.loading ? { ...current, loading: false } : current)
    })
  }
  async function openModuleResults() {
    const key = moduleKey(moduleSubject, moduleTopic)
    const mod = state.current?.progress.modules?.[key] ?? moduleView
    if (!mod || !moduleSubject || !moduleTopic) return
    setModuleResults({ subject: moduleSubject, topic: moduleTopic, loading: true })
    go('Module results')
    const attempted = mod.ids.filter((id) => mod.latest[id])
    for (let i = 0; i < attempted.length; i += 20) {
      const ids = attempted.slice(i, i + 20)
      try {
        await request('review', { ids, subject: moduleSubject, topic: moduleTopic })
      } catch {
        /* results still show scores if an explanation batch fails */
      }
    }
    setModuleResults((current) => current ? { ...current, loading: false } : current)
  }
  function answer(pick: number) {
    if (!test || !questionId) return
    setSaveState('saving')
    if (!answerMutation.current) answerMutation.current = crypto.randomUUID()
    void mutate('answer', { id: questionId, pick, mutationId: answerMutation.current }, undefined, (response) => {
      answerMutation.current = null
      setSaveState('saved')
      window.setTimeout(() => setSaveState('idle'), 2000)
      const updated = response.progress?.tests[0]
      const last = updated?.answers.at(-1)
      focusNext.current = true
      if (!test.until && last) {
        setReview(last)
        if (response.review) setReviewQuestion(response.review as Question)
        else void retryReview(last.id)
      }
      else if (updated?.done) openResults(updated.started, true)
    })
  }
  async function signOut() {
    try {
      const response = await fetch('/api/auth/sign-out', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({}),
      })
      if (!response.ok) throw new Error('Could not sign out. Try again.')
      sessionStorage.removeItem('pb')
      clearStudyPlace()
      window.location.assign('/')
    } catch { setError('Could not sign out. Check your connection and try again.') }
  }
  if (!data) return <main className="pb-bootstrap"><LockinDocLogo />
    {error ? <EmptyState icon={RefreshCw} title="Couldn’t open LockinDoc" description={error}>
      {needsSignIn ? <Link className="pb-button-primary" href="/">Sign in</Link> : <button className="pb-button-primary" onClick={() => void reload()}>Retry</button>}
    </EmptyState> : <StudySkeleton />}</main>

  const p = data.progress
  const ent = data.entitlements
  const name = data.fullName?.trim().split(/\s+/)[0] || data.username
  const hooks = {
    busy, progress: p, name,
    canBookmark: !guest && (ent?.bookmarkLimit ?? 1) > 0,
    canMedai: !guest && !!ent?.medaiEnabled,
    onBookmark: async (id: string) => {
      const current = state.current
      if (!current) return false
      const flagged = current.progress.flags.includes(id)
      const flags = flagged ? current.progress.flags.filter((item) => item !== id) : [...current.progress.flags, id]
      const next = { ...current, progress: { ...current.progress, flags } }
      state.current = next
      setData(next)
      setNotice(flagged ? 'Bookmark removed.' : 'Question bookmarked.')
      try {
        await request('flag', { id })
        return true
      } catch (reason) {
        const rollback = state.current
        if (!rollback) return false
        const restored = {
          ...rollback,
          progress: {
            ...rollback.progress,
            flags: flagged
              ? [...rollback.progress.flags, id]
              : rollback.progress.flags.filter((item) => item !== id),
          },
        }
        state.current = restored
        setData(restored)
        handleError(reason)
        return false
      }
    },
    onNote: guest ? undefined : (id: string, text: string) => mutate('note', { id, text }, 'Note saved.'),
    onHighlight: guest ? undefined : (id: string, spans: HighlightSpan[]) => mutate('highlight', { id, spans }),
    onReport: guest ? undefined : setReport,
    onMedai: (question: Question) => {
      setChatQuestion(question)
      setMedaiOpen(true)
    },
  }
  const nav = guest ? guestViews : [...views, ...(ent?.medaiEnabled ? ['MedAI'] : []), ...(data.role === 'student' ? [] : ['Admin'])]
  const resultTest = (results && p.tests.find((item) => item.started === results.started))
    || (view === 'Results' ? p.tests.find((item) => item.done) : undefined)
  const moduleResultState = moduleResults
    ? p.modules?.[moduleResults.topic ? `${moduleResults.subject}::${moduleResults.topic}` : moduleResults.subject]
    : undefined
  const moduleLimit = ent?.questionLimit ?? 15
  const completedDemo =
    !guest &&
    !!ent &&
    !ent.paid &&
    (data.catalogMeta ?? []).filter((m) => (m.demoAvailable ?? 0) > 0).length > 0 &&
    (data.catalogMeta ?? [])
      .filter((m) => (m.demoAvailable ?? 0) > 0)
      .every((m) => {
        const ids = new Set(data.catalog.filter((q) => q.subject === m.subject).map((q) => q.id))
        const unique = new Set<string>()
        for (const t of p.tests) {
          for (const a of t.answers) {
            if (a.id && ids.has(a.id)) unique.add(a.id)
          }
        }
        return unique.size >= Math.min(moduleLimit, m.demoAvailable ?? moduleLimit)
      })
  const demoAnswers = guest && completedDemo ? p.tests.flatMap((item) => item.answers.filter((a) => a.pick >= 0)) : []
  const q = question(questionId ?? '')
  const openQuestion = (view === 'Module' ? (reviewQuestion ?? moduleQuestion) : (reviewQuestion ?? q)) as Question | null
  function openMedai(question: Question | null = openQuestion) {
    setChatQuestion(question)
    setMedaiOpen(true)
  }
  async function askMedai(questionIdForChat: string | undefined, text: string, history: { role: 'user' | 'assistant'; content: string }[], mode?: string) {
    const response = await fetch('/api/medai/chat', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ questionId: questionIdForChat, text, mode, history }),
    })
    const reply = await response.json()
    if (!response.ok || reply.error) throw new Error(reply.error || 'Dr Cat could not respond.')
    if (typeof reply.medaiRemaining === 'number' && state.current?.entitlements) {
      const current = state.current
      const entitlements = {
        ...current.entitlements!,
        medaiLiveRemaining: reply.medaiRemaining,
        medaiLifetimeUsed: Math.max(0, current.entitlements!.medaiLifetimeLimit - reply.medaiRemaining),
      }
      const next = {
        ...current,
        entitlements,
        medaiMonthlyRemaining:
          ent?.paid && typeof reply.medaiRemaining === 'number'
            ? reply.medaiRemaining
            : current.medaiMonthlyRemaining,
      }
      state.current = next
      setData(next)
    } else {
      await request('load').catch(() => null)
    }
    if (!reply.reply) throw new Error('Dr Cat returned no explanation. Try asking again.')
    return String(reply.reply)
  }
  return <div className={`pb-workspace${solvingQuestions ? ' is-solving' : ''}${solvingQuestions && navOpen ? ' is-nav-open' : ''}`}>
    <a className="pb-skip" href="#study-main">Skip to study content</a>
    <header className="pb-app-header"><div className="pb-app-header__inner">
      {solvingQuestions ? (
        <LockinDocLogo onClick={() => setNavOpen((open) => !open)} expanded={navOpen} />
      ) : (
        <LockinDocLogo href={guest ? '/demo' : '/study'} />
      )}
      <div className="pb-header-actions">
        <span className="pb-badge">LockinDoc</span>
        <ThemeToggle />
        {!guest && ent?.medaiEnabled && <button className="pb-header-link" onClick={() => openMedai(openQuestion)}><Sparkles size={17} aria-hidden="true" /> Dr Cat</button>}
        {guest ? <Link className="pb-header-link" href="/">Sign in</Link> : <button className="pb-header-link" onClick={() => void signOut()}><LogOut size={17} aria-hidden="true" /> Sign out</button>}
      </div>
    </div></header>
    <div className="pb-shell">
      {solvingQuestions && navOpen && (
        <button type="button" className="pb-nav-backdrop" aria-label="Hide study menu" onClick={() => setNavOpen(false)} />
      )}
      <StudyNav view={view} items={nav} communityUnread={data.communityUnread ?? 0} onGo={(name) => { if (name === 'MedAI') { openMedai(openQuestion); return } go(name) }} />
      <main id="study-main" tabIndex={-1} ref={main} className="pb-main">
        {progressViews.includes(view as (typeof progressViews)[number]) && (
          <StudySectionTabs tabs={progressViews} view={view} onPick={go} />
        )}
        {savedViews.includes(view as (typeof savedViews)[number]) && (
          <StudySectionTabs tabs={savedViews} view={view} onPick={go} />
        )}
        {error && <div className="pb-error-banner" role="alert"><p>{error}</p><div className="pb-actions">
          {needsSignIn ? <Link className="pb-button-ghost" href="/">Sign in</Link> : <button className="pb-button-ghost" onClick={() => view === 'Plans' || view === 'Discussion' ? void loadSection(view) : void reload()}>Refresh</button>}
          <button className="pb-icon-button" aria-label="Dismiss error" onClick={() => setError('')}><X aria-hidden="true" /></button></div></div>}
        {(view === 'Dashboard' || view === 'Performance') && <StudyOverview name={name} guest={guest} exam={data.exam} catalog={data.catalog} catalogCount={data.catalogCount} meta={data.catalogMeta} progress={p}
          mode={view === 'Dashboard' ? 'home' : 'performance'} limit={ent?.paid ? undefined : ent?.questionLimit} onGo={go} onPractice={practice} onModule={(subject) => void openModule(subject)} withDrCat={!guest && !!ent?.medaiEnabled} />}
        {view === 'Create test' && (
          <PracticeHub
            catalog={data.catalog}
            progress={p}
            meta={data.catalogMeta}
            paid={!!ent?.paid}
            demoLimit={ent?.questionLimit ?? 15}
            onModule={(subject, restart) => void openModule(subject, restart)}
            onCustom={() => {
              const unfinished = state.current?.progress.tests[0]
              if (unfinished && !unfinished.done) setPendingSwitch({ kind: 'builder' })
              else go('Custom test')
            }}
            onRevision={(pool, subject) => practice({ pool, subject })}
          />
        )}
        {view === 'Module' && moduleSubject && !moduleTopic && (
          <TopicPicker
            subject={moduleSubject}
            catalog={data.catalog}
            progress={p}
            onTopic={(topic) => void openTopic(moduleSubject, topic)}
            onReset={(topic) => resetTopic(moduleSubject, topic)}
            onBack={() => go('Create test')}
          />
        )}
        {view === 'Module' && moduleTopic && !moduleView && (
          <p className="pb-helper">Opening {moduleTopic}…</p>
        )}
        {view === 'Module' && moduleTopic && moduleView && (
          <div className="pb-topic-layout">
            <TopicRail
              subject={moduleSubject}
              topic={moduleTopic}
              catalog={data.catalog}
              progress={p}
              onTopic={(topic) => void openTopic(moduleSubject, topic)}
              onBack={() => {
                setModuleTopic('')
                setModuleView(null)
                setModuleQuestion(null)
              }}
            />
          <QuestionWorkspace
            question={moduleQuestion}
            review={reviewQuestion}
            attempt={review}
            index={moduleView.index}
            total={moduleView.ids.length}
            moduleState={moduleView}
            catalog={data.catalog}
            moduleTopic={moduleTopic}
            name={name}
            onTopic={(topic) => void openTopic(moduleSubject, topic)}
            progress={p}
            busy={busy}
            saveState={saveState === 'saving' ? 'Saving…' : saveState === 'saved' ? 'Saved' : saveState === 'retry' ? 'Connection interrupted — retrying may help.' : saveState === 'error' ? 'Could not save — try again.' : 'idle'}
            onAnswer={(pick) => {
              const id = moduleView.ids[moduleView.index]
              setSaveState('saving')
              if (!answerMutation.current) answerMutation.current = crypto.randomUUID()
              void mutate('module_answer', { subject: moduleSubject, topic: moduleTopic, id, pick, mutationId: answerMutation.current }, undefined, (response) => {
                answerMutation.current = null
                setSaveState('saved')
                if (response.attempt) setReview({ id: response.attempt.id, pick: response.attempt.pick, ok: response.attempt.ok })
                if (response.review) setReviewQuestion(response.review as Question)
                const mod = response.module ?? state.current?.progress.modules?.[moduleKey(moduleSubject, moduleTopic)]
                if (mod) void prefetchModule(moduleSubject, mod.ids, mod.index)
              })
            }}
            onSkip={() => {
              const id = moduleView.ids[moduleView.index]
              void mutate('module_skip', { subject: moduleSubject, topic: moduleTopic, id }, undefined, (response) => {
                if (response.attempt) setReview({ id: response.attempt.id, pick: -1, ok: false })
                if (response.review) setReviewQuestion(response.review as Question)
              })
            }}
            onPrev={() => {
              gotoModule(Math.max(0, moduleView.index - 1))
            }}
            onNext={() => {
              gotoModule(Math.min(moduleView.ids.length - 1, moduleView.index + 1))
            }}
            onGoto={(index) => {
              gotoModule(index)
            }}
            onBookmark={(id) => void hooks.onBookmark(id)}
            onNote={hooks.onNote}
            onHighlight={hooks.onHighlight}
            onReset={() => resetTopic(moduleSubject, moduleTopic)}
            onReport={hooks.onReport}
            onMedai={(question) => openMedai(question as Question)}
            canMedai={!!ent?.medaiEnabled}
            onRetryReview={() => moduleQuestion && void retryReview(moduleQuestion.id)}
            onBackToTopics={() => {
              setModuleTopic('')
              setModuleView(null)
              setModuleQuestion(null)
            }}
            onShowResults={() => void openModuleResults()}
          />
          </div>
        )}
        {(view === 'Custom test' || view === 'Revision') && ((active || reviewingTutor) && test ? (
          <QuestionWorkspace
            question={q ?? reviewQuestion}
            review={review ? (reviewQuestion ?? question(review.id) ?? null) : null}
            attempt={review}
            index={review ? Math.max(0, test.answers.length - 1) : test.answers.length}
            total={test.ids.length}
            navIds={test.ids}
            name={name}
            progress={p}
            busy={busy}
            saveState={saveState === 'saving' ? 'Saving…' : saveState === 'saved' ? 'Saved' : saveState === 'retry' ? 'Connection interrupted — retrying may help.' : saveState === 'error' ? 'Could not save — try again.' : 'idle'}
            timedRemaining={test.until ? seconds : null}
            onAnswer={answer}
            onSkip={() => answer(-1)}
            onPrev={() => {
              const previous = test.answers[Math.max(0, (review ? test.answers.length - 2 : test.answers.length - 1))]
              if (!previous || test.until) return
              setReview(previous)
              void retryReview(previous.id)
            }}
            onNext={() => {
              focusNext.current = true
              setReview(null)
              setReviewQuestion(null)
              if (test.done) openResults(test.started, true)
            }}
            onGoto={(nextIndex) => {
              const answered = test.answers[nextIndex]
              if (!answered || test.until) return
              setReview(answered)
              void retryReview(answered.id)
            }}
            onBookmark={(id) => void hooks.onBookmark(id)}
            onNote={hooks.onNote}
            onHighlight={hooks.onHighlight}
            onReport={hooks.onReport}
            onMedai={(question) => openMedai(question as Question)}
            canMedai={!!ent?.medaiEnabled}
            onRetryReview={() => review && void retryReview(review.id)}
            onFinish={() => void mutate('finish', {}, undefined, (response) => {
              const updated = response.progress?.tests[0]
              if (updated) openResults(updated.started, true)
            })}
          />
        ) : !data.catalog.length ? <StudySkeleton /> : <PracticeSetup key={filterVersion} filters={filters} catalog={data.catalog} progress={p} timed={!guest && (ent?.timedMode ?? true)} max={ent?.paid ? 200 : ent?.questionLimit ?? 15}
              busy={busy} onStart={(fields) => void mutate('start', fields, undefined, () => { focusNext.current = true; setReview(null); setReviewQuestion(null); go('Custom test') })} />)}
        {view === 'Results' && resultTest && <TestResults key={resultTest.started} test={resultTest} earned={results?.celebrate ?? false} hooks={hooks} catalog={data.catalog} question={question}
          loading={!!results?.loading} onRetry={(id) => void retryReview(id)}
          onRetryMissed={() => { setResults(null); practice({ pool: 'Incorrect' }) }}
          onPractiseTopic={(topic) => {
            const subject = data.catalog.find((item) => item.topic === topic)?.subject
            setResults(null)
            if (subject) void openTopic(subject, topic)
            else practice({ pool: 'Incorrect' })
          }}
          onPractice={() => { setResults(null); practice() }} />}
        {view === 'Results' && !resultTest && <EmptyState icon={History} title="Results are not ready yet" description="Finish a practice test, then open results again.">
          <button className="pb-button-primary" onClick={() => go('Previous tests')}>Previous tests</button>
        </EmptyState>}
        {view === 'Module results' && moduleResults && moduleResultState && <ModuleResults
          subject={moduleResults.subject}
          topic={moduleResults.topic}
          moduleState={moduleResultState}
          question={question}
          catalog={data.catalog}
          hooks={hooks}
          loading={moduleResults.loading}
          onRetry={(id) => void retryReview(id)}
          onRetryMissed={() => {
            setModuleResults(null)
            practice({ pool: 'Incorrect', subject: moduleResults.subject })
          }}
          onPractiseTopic={(topic) => {
            setModuleResults(null)
            void openTopic(moduleResults.subject, topic)
          }}
          onContinueUnanswered={() => {
            const subject = moduleResults.subject
            const topic = moduleResults.topic
            setModuleResults(null)
            void openTopic(subject, topic).then(() => {
              const mod = state.current?.progress.modules?.[moduleKey(subject, topic)]
              const index = mod ? firstUnansweredIndex(mod.ids, mod.latest) : -1
              if (index >= 0) void mutate('module_goto', { subject, topic, index })
            })
          }}
          onBack={() => {
            setModuleResults(null)
            go('Module')
          }}
          onPractice={() => {
            setModuleResults(null)
            setModuleTopic('')
            setModuleView(null)
            setModuleQuestion(null)
            go('Module')
          }}
        />}
        {view === 'Module results' && (!moduleResults || !moduleResultState) && <EmptyState icon={History} title="Topic results are not ready yet" description="Open a topic, answer questions, then choose See results.">
          <button className="pb-button-primary" onClick={() => go('Create test')}>Back to modules</button>
        </EmptyState>}
        {view === 'Previous tests' && <><PageIntro label="Your library" title="Previous tests" description="Pick up an unfinished round or review your reasoning." />
          {!p.tests.length && <EmptyState icon={History} title="Your test history starts here" description="Create your first practice test to begin tracking your performance."><button className="pb-button-primary" onClick={() => practice()}>Create a test</button></EmptyState>}
          {p.tests.map((t, i) => <section key={t.sessionId ?? `${t.started}-${i}`} className="pb-panel pb-tool-row">
            <div><h2>{t.until ? 'Timed practice' : 'Tutor practice'}</h2><p className="pb-helper">{studyDate(t.started)} · {t.done ? `${t.answers.filter((a) => a.ok).length}/${testSize(t)} correct` : `${t.answers.length}/${testSize(t)} submitted`}</p></div>
            <button className="pb-button-ghost" onClick={() => t.done ? openResults(t.started, false) : go('Custom test')}>{t.done ? 'Review' : 'Resume'} <ArrowRight aria-hidden="true" /></button>
          </section>)}</>}
        {(view === 'Planner' || view === 'Flashcards') && <StudyList key={view} kind={view === 'Planner' ? 'tasks' : 'cards'} items={view === 'Planner' ? p.tasks : p.cards} busy={busy} exam={data.exam}
          onAdd={(fields) => mutate(view === 'Planner' ? 'tasks' : 'cards', fields, view === 'Planner' ? 'Study task added.' : 'Flashcard created.')}
          onToggle={(index) => void mutate(view === 'Planner' ? 'tasks' : 'cards', { index },
            (view === 'Planner' ? p.tasks : p.cards)[index]?.done ? 'Reopened.' : view === 'Planner' ? 'Study task completed.' : 'Flashcard marked learned.')}
          onRemove={(index) => void mutate(view === 'Planner' ? 'tasks' : 'cards', { index, remove: true }, 'Removed.')}
          onReschedule={view === 'Planner' ? (index, detail) => void mutate('tasks', { index, detail }, 'Study task rescheduled.') : undefined} />}
        {view === 'Notebook' && <Notebook progress={p} question={question} busy={busy} onSave={(id, text) => hooks.onNote?.(id, text) ?? Promise.resolve(false)} onPractice={() => practice()} />}
        {view === 'Bookmarks' && <Bookmarks flags={p.flags} question={question} busy={busy} loading={sectionLoading} onRemove={(id) => void hooks.onBookmark(id)} onPractice={() => practice({ pool: p.flags.length ? 'Marked' : 'All' })} />}
        {view === 'Discussion' && <Community posts={posts} loading={sectionLoading} canPost={!guest} staff={data.role !== 'student'} communityAdmin={!!data.communityAdmin} busy={busy}
          onPost={(text, parent, imagePath) => mutate('post', { text, parent, imagePath }, 'Discussion posted.', (r) => setPosts(r.posts ?? []))}
          onPin={(id, pinned) => { void mutate(pinned ? 'pin' : 'unpin', { id }, pinned ? 'Thread pinned.' : 'Thread unpinned.', (r) => setPosts(r.posts ?? [])) }}
          onDelete={(id) => { if (window.confirm(posts.some((post) => post.parent === id) ? 'Delete this post and all replies to it?' : 'Delete this post?')) void mutate('delete', { id }, 'Post deleted.', (r) => setPosts(r.posts ?? [])) }} />}
        {view === 'Achievements' && <Achievements progress={p} catalog={data.catalog} />}
        {view === 'Account' && (
          <>
            <PageIntro
              label="Account"
              title="Your account"
              description="Password, devices, and profile."
            />
            <section className="pb-panel pb-flow">
              <h2>{data.fullName || data.username}</h2>
              <dl className="pb-profile">
                {data.email ? (
                  <div><dt>Email</dt><dd>{data.email}</dd></div>
                ) : null}
                <div><dt>College</dt><dd>{data.college || '—'}</dd></div>
                <div><dt>Expected exam date</dt><dd>{data.exam || '—'}</dd></div>
              </dl>
            </section>
            <AccountChangePassword />
            <AccountDevicesPanel />
          </>
        )}
        {guest && view === 'Dashboard' && <MedAIExampleShowcase questionId={data.catalog[0]?.id ?? ''} />}
        {guest && completedDemo && (view === 'Dashboard' || view === 'Results') &&
          <GuestConvertCard correct={demoAnswers.filter((a) => a.ok).length} answered={demoAnswers.length} />}
        {!guest && completedDemo && ent && !ent.paid && (view === 'Dashboard' || view === 'Results') && <DemoCompletionReport progress={p}
          questionLimit={ent.questionLimit} medaiUsed={ent.medaiLifetimeUsed} medaiLimit={ent.medaiLifetimeLimit} />}
      </main>
    </div>
    {report && <ReportQuestionDialog key={report} questionId={report} open onClose={() => setReport(null)}
      onSubmit={async (category, comment) => { await request('report', { id: report, category, comment }); setNotice('Report sent to the editors.') }} />}
    {pendingSwitch && <Dialog titleId="pb-switch-title" onClose={() => setPendingSwitch(null)}>
      <div className="pb-flow">
        <h2 id="pb-switch-title">You have a test in progress</h2>
        <p>Save it at question {(p.tests[0]?.answers.length ?? 0) + 1} and switch to the selected activity?</p>
        <div className="pb-actions">
          <button type="button" className="pb-button-primary" onClick={() => void saveAndSwitch()}>Save and switch</button>
          <button type="button" className="pb-button-ghost" onClick={() => { setPendingSwitch(null); go('Custom test') }}>Resume current</button>
          <button type="button" className="pb-button-ghost" onClick={() => setPendingSwitch(null)}>Cancel</button>
        </div>
      </div>
    </Dialog>}
    {medaiOpen && <MedAIDialog key={chatQuestion?.id ?? 'general'} open answered={chatQuestion ? latestByQuestion(p).has(chatQuestion.id) : false} plan={data.plan} context={chatQuestion ? `${chatQuestion.subject} · ${chatQuestion.topic}` : undefined} stem={chatQuestion ? plainText(chatQuestion.stem) : undefined} questionId={chatQuestion?.id} guest={guest}
      remaining={guest ? undefined : ent?.paid ? data.medaiMonthlyRemaining : ent?.medaiLiveRemaining}
      entitled={!guest && !!ent?.medaiEnabled && data.medaiMonthlyRemaining !== 0}
      onClose={() => setMedaiOpen(false)}
      onAsk={(text, mode, history, questionId) => askMedai(questionId, text, history, mode)}
      onSave={hooks.onNote && chatQuestion ? async (text) => hooks.onNote?.(chatQuestion.id, [p.notes[chatQuestion.id], text].filter(Boolean).join('\n\n').slice(0, 2000)) ?? false : undefined}
      onFlashcard={guest ? undefined : (front, back) => mutate('cards', { text: front, detail: back }, 'Flashcard created.')} />}
    {notice && <div className="pb-notice" role="status"><Check aria-hidden="true" /><span>{notice}</span><button className="pb-icon-button" aria-label="Dismiss notification" onClick={() => setNotice('')}><X aria-hidden="true" /></button></div>}
  </div>
}
