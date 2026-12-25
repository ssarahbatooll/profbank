'use client'

import { BookmarkPlus, Copy, Layers, Send, Sparkles, X } from 'lucide-react'
import { useState } from 'react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Dialog } from '@/components/ui/Dialog'

import type { MedaiTutorMode } from '@/server/medai/modes'
import { MEDAI_MODE_LABELS } from '@/server/medai/modes'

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

export function MedAIDialog({
  open,
  plan,
  context,
  stem,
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
  guest: boolean
  remaining?: number
  entitled: boolean
  onClose: () => void
  onAsk: (
    text: string,
    mode: MedaiTutorMode | undefined,
    history: { role: 'user' | 'assistant'; content: string }[],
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
  if (!open) return null

  async function runQuick(mode: MedaiTutorMode) {
    if (!entitled || loading) return
    const prompt = MEDAI_MODE_LABELS[mode]
    setLoading(true)
    setError('')
    setStatus('')
    try {
      const reply = await onAsk(prompt, mode, [])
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
      const reply = await onAsk(prompt, 'follow_up', history)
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
          <button type="button" className="pb-button-ghost" onClick={onClose} aria-label="Close Dr Cat"><X aria-hidden="true" /> Close</button>
        </header>
        <div className="pb-medai-scroll pb-flow">
          {stem ? <details className="pb-details" open><summary>{context || 'Current question'}</summary><p>{stem}</p></details> : <p className="pb-helper">Ask any study question. If a LockinDoc question is open, Dr Cat reads that question before explaining.</p>}
          {remaining !== undefined && <p className="pb-badge">{remaining} {plan === 'medai' ? '' : 'free '}{remaining === 1 ? 'request' : 'requests'} remaining{plan === 'medai' && ' · rolling 30-day allowance'}</p>}
          {!entitled && <div className="pb-callout pb-flow"><p>{guest ? 'Create a free account for three live question-specific explanations.' :
            remaining === 0 ? plan === 'medai' ? 'You’ve reached your rolling request limit. Requests become available as earlier usage leaves the 30-day window.' :
              'You’ve used your free requests. LockinDoc + Dr Cat includes continued access.' :
              'Live explanations are not available with your current access.'}</p>
            </div>}
          {entitled && !chat.length && stem && (
            <>
              <div className="pb-medai-prompts">
                {QUICK_MODES.map((mode) => (
                  <button
                    type="button"
                    key={mode}
                    disabled={loading}
                    onClick={() => void runQuick(mode)}
                  >
                    {mode === 'follow_up' ? 'Explain my incorrect answer' : MEDAI_MODE_LABELS[mode]}
                  </button>
                ))}
              </div>
              <details className="pb-details">
                <summary>More tutoring modes</summary>
                <div className="pb-medai-prompts">
                  {MORE_MODES.map((mode) => (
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
        </div>
        <form onSubmit={submit} className="pb-medai-compose pb-flow">
          <label htmlFor="pb-medai-input">{stem ? 'Ask about this question' : 'Your question'}</label>
          <textarea id="pb-medai-input" className="pb-textarea" rows={2} maxLength={2000} required disabled={!entitled || loading}
            placeholder={stem ? 'What would you like to understand?' : 'Ask any medical study question'} value={text} onChange={(e) => setText(e.target.value)} />
          <div className="pb-actions pb-end"><span className="pb-helper">Verify clinical details. No patient information.</span>
            <button type="submit" className="pb-button-primary" disabled={!entitled || loading || !text.trim()}><Send aria-hidden="true" />{loading ? 'Asking…' : 'Ask Dr Cat'}</button></div>
        </form>
      </div>
    </Dialog>
  )
}