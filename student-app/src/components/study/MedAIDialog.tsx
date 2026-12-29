'use client'

import { BookmarkPlus, Copy, History, Layers, Send, Sparkles, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Dialog } from '@/components/ui/Dialog'

import type { MedaiTutorMode } from '@/server/medai/modes'
import { MEDAI_MODE_LABELS } from '@/server/medai/modes'

const BEFORE_MODES: MedaiTutorMode[] = ['read_stem', 'one_hint', 'simplify']
const AFTER_MODES: MedaiTutorMode[] = ['why_choice', 'compare_conditions', 'roman_urdu', 'flashcard']
const QUICK_MODES: MedaiTutorMode[] = [
  'explain_question',
  'explain_options',
  'simplify',
  'follow_up',
]

const MORE_MODES: MedaiTutorMode[] = [
  'clinical_reasoning',
  'compare_conditions',
  'high_yield',
  'viva',
  'test_understanding',
]

type HistoryThread = {
  id: string
  question_id: string | null
  title: string
  updated_at: string
}

export function MedAIDialog({
  open,
  plan,
  context,
  stem,
  questionId,
  answered = false,
  guest,
  remaining,
  entitled,
  onClose,
  onAsk,
  onSave,
  onFlashcard,
}: {
  open: boolean
  plan: string
  context?: string
  stem?: string
  questionId?: string
  answered?: boolean
  guest: boolean
  remaining?: number
  entitled: boolean
  onClose: () => void
  onAsk: (
    text: string,
    mode: MedaiTutorMode | undefined,
    history: { role: 'user' | 'assistant'; content: string }[],
    questionId?: string,
  ) => Promise<string>
  onSave?: (text: string) => Promise<boolean>
  onFlashcard?: (front: string, back: string) => Promise<boolean>
}) {
  const [chat, setChat] = useState<{ prompt: string; reply: string }[]>([])
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [saving, setSaving] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [threads, setThreads] = useState<HistoryThread[]>([])
  const [activeQuestionId, setActiveQuestionId] = useState(questionId)
  const [activeStem, setActiveStem] = useState(stem)
  const [activeContext, setActiveContext] = useState(context)

  useEffect(() => {
    if (!open || guest) return
    let cancelled = false
    setHistoryOpen(false)
    const query = questionId
      ? `/api/medai/history?questionId=${encodeURIComponent(questionId)}`
      : '/api/medai/history?general=1'
    void fetch(query, { credentials: 'include' })
      .then((r) => r.json())
      .then((payload: { turns?: { prompt: string; reply: string }[]; thread?: HistoryThread | null }) => {
        if (cancelled) return
        setActiveQuestionId(questionId)
        setActiveStem(stem)
        setActiveContext(context)
        setChat(payload.turns ?? [])
      })
      .catch(() => null)
    return () => {
      cancelled = true
    }
  }, [open, guest, questionId, stem, context])

  if (!open) return null

  async function openHistory() {
    setHistoryOpen(true)
    setError('')
    try {
      const r = await fetch('/api/medai/history', { credentials: 'include' })
      const payload = (await r.json()) as { threads?: HistoryThread[]; error?: string }
      if (!r.ok) throw new Error(payload.error || 'Could not load past chats.')
      setThreads(payload.threads ?? [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load past chats.')
    }
  }

  async function openThread(thread: HistoryThread) {
    setLoading(true)
    setError('')
    try {
      const r = await fetch(`/api/medai/history?threadId=${encodeURIComponent(thread.id)}`, { credentials: 'include' })
      const payload = (await r.json()) as {
        turns?: { prompt: string; reply: string }[]
        thread?: HistoryThread | null
        error?: string
      }
      if (!r.ok) throw new Error(payload.error || 'Could not open that chat.')
      setChat(payload.turns ?? [])
      setActiveQuestionId(thread.question_id ?? undefined)
      setActiveContext(thread.title)
      setActiveStem(thread.question_id ? thread.title : undefined)
      setHistoryOpen(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not open that chat.')
    } finally {
      setLoading(false)
    }
  }

  async function runQuick(mode: MedaiTutorMode) {
    if (!entitled || loading) return
    const prompt = MEDAI_MODE_LABELS[mode]
    setLoading(true)
    setError('')
    setStatus('')
    try {
      const history = chat.flatMap((turn) => [
        { role: 'user' as const, content: turn.prompt },
        { role: 'assistant' as const, content: turn.reply },
      ])
      const reply = await onAsk(prompt, mode, history, activeQuestionId)
      setChat((c) => [...c, { prompt, reply }])
      setText('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Dr Cat could not respond. Try again.')
    } finally {
      setLoading(false)
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const prompt = text.trim()
    if (!entitled || !prompt || loading) return
    setLoading(true)
    setError('')
    setStatus('')
    try {
      const history = chat.flatMap((turn) => [
        { role: 'user' as const, content: turn.prompt },
        { role: 'assistant' as const, content: turn.reply },
      ])
      const reply = await onAsk(prompt, 'follow_up', history, activeQuestionId)
      setChat((c) => [...c, { prompt, reply }])
      setText('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Dr Cat could not respond. Try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog titleId="medai-title" className="pb-medai-dialog" onClose={onClose}>
      <div className="pb-medai-layout">
        <header className="pb-medai-head">
          <span className="pb-icon-tile"><Sparkles aria-hidden="true" /></span>
          <div><h2 id="medai-title">Dr Cat</h2><p className="pb-helper">Your personal medical study companion</p></div>
          <div className="pb-actions">
            {!guest && <button type="button" className="pb-button-ghost" onClick={() => void openHistory()}><History aria-hidden="true" /> Past chats</button>}
            <button type="button" className="pb-button-ghost" onClick={onClose} aria-label="Close Dr Cat"><X aria-hidden="true" /> Close</button>
          </div>
        </header>
        <div className="pb-medai-scroll pb-flow">
          {historyOpen ? (
            <section className="pb-flow" aria-label="Past Dr Cat chats">
              <h3>Your saved chats</h3>
              {!threads.length && <p className="pb-helper">No saved chats yet. Ask Dr Cat about a question and it will stay here.</p>}
              {threads.map((thread) => (
                <button type="button" key={thread.id} className="pb-button-ghost pb-medai-history-item" onClick={() => void openThread(thread)}>
                  <strong>{thread.title}</strong>
                  <span className="pb-helper">{new Date(thread.updated_at).toLocaleString()}</span>
                </button>
              ))}
            </section>
          ) : (
            <>
          {activeStem ? <details className="pb-details" open><summary>{activeContext || 'Current question'}</summary><p>{activeStem}</p></details> : <p className="pb-helper">Ask any study question. If a LockinDoc question is open, Dr Cat reads that question before explaining.</p>}
          {remaining !== undefined && <p className="pb-badge">{remaining} {plan === 'medai' ? '' : 'free '}{remaining === 1 ? 'request' : 'requests'} remaining{plan === 'medai' && ' · rolling 30-day allowance'}</p>}
          {!entitled && <div className="pb-callout pb-flow"><p>{guest ? 'Create a free account for three live question-specific explanations.' :
            remaining === 0 ? plan === 'medai' ? 'You’ve reached your rolling request limit. Requests become available as earlier usage leaves the 30-day window.' :
              'You’ve used your free requests. LockinDoc + Dr Cat includes continued access.' :
              'Live explanations are not available with your current access.'}</p>
            </div>}
          {entitled && !chat.length && activeStem && (
            <>
              <div className="pb-medai-prompts">
                {(answered ? AFTER_MODES : BEFORE_MODES).map((mode) => (
                  <button
                    type="button"
                    key={mode}
                    disabled={loading}
                    onClick={() => void runQuick(mode)}
                  >
                    {MEDAI_MODE_LABELS[mode]}
                  </button>
                ))}
              </div>
              <details className="pb-details">
                <summary>More tutoring modes</summary>
                <div className="pb-medai-prompts">
                  {[...QUICK_MODES, ...MORE_MODES].filter((mode) => answered || !['explain_question', 'explain_options', 'follow_up'].includes(mode)).map((mode) => (
                    <button type="button" key={mode} disabled={loading} onClick={() => void runQuick(mode)}>
                      {MEDAI_MODE_LABELS[mode]}
                    </button>
                  ))}
                </div>
              </details>
            </>
          )}
          <div className="pb-flow" role="log" aria-label="Dr Cat conversation" aria-live="polite">
            {chat.map(({ prompt, reply }, index) => <section key={index} className="pb-medai-turn pb-flow">
              <p className="pb-medai-prompt"><strong>You</strong><br />{prompt}</p>
              <div className="pb-medai-content"><Markdown skipHtml remarkPlugins={[remarkGfm]} disallowedElements={['img', 'a', 'h1', 'h2']} unwrapDisallowed
                components={{ table: ({ children }) => <div className="pb-table-scroll" tabIndex={0} role="region" aria-label="Explanation table"><table>{children}</table></div> }}>{reply}</Markdown></div>
              <div className="pb-actions">
                <button className="pb-button-ghost" onClick={async () => {
                  try { await navigator.clipboard.writeText(reply); setStatus('Explanation copied.') } catch { setStatus('Could not access the clipboard.') }
                }}><Copy aria-hidden="true" /> Copy</button>
                {onSave && <button className="pb-button-ghost" disabled={saving} onClick={async () => {
                  setSaving(true); try { setStatus(await onSave(reply) ? 'Saved to notebook.' : 'Could not save this note. Check your connection or demo allowance.') } finally { setSaving(false) }
                }}><BookmarkPlus aria-hidden="true" /> Save note</button>}
                {onFlashcard && stem && <button className="pb-button-ghost" disabled={saving} onClick={async () => {
                  setSaving(true); try { setStatus(await onFlashcard(stem.slice(0, 500), reply.slice(0, 1000)) ? 'Flashcard created.' : 'Could not create the flashcard. Check your connection or demo allowance.') } finally { setSaving(false) }
                }}><Layers aria-hidden="true" /> Make flashcard</button>}
              </div>
            </section>)}
            {loading && <p className="pb-medai-wait"><Sparkles size={16} aria-hidden="true" /> Looking at the clinical reasoning…</p>}
          </div>
          {status && <p role="status" className="pb-helper">{status}</p>}
            {error && <p role="alert" className="pb-alert">{error}</p>}
            </>
          )}
          {historyOpen && error && <p role="alert" className="pb-alert">{error}</p>}
        </div>
        <form onSubmit={submit} className="pb-medai-compose pb-flow">
          <label htmlFor="pb-medai-input">{activeStem ? 'Ask about this question' : 'Your question'}</label>
          <textarea id="pb-medai-input" className="pb-textarea" rows={2} maxLength={2000} required disabled={!entitled || loading}
            placeholder={activeStem ? 'What would you like to understand?' : 'Ask any medical study question'} value={text} onChange={(e) => setText(e.target.value)} />
          <div className="pb-actions pb-end"><span className="pb-helper">Verify clinical details. No patient information.</span>
            <button type="submit" className="pb-button-primary" disabled={!entitled || loading || !text.trim()}><Send aria-hidden="true" />{loading ? 'Asking…' : 'Ask Dr Cat'}</button></div>
        </form>
      </div>
    </Dialog>
  )
}