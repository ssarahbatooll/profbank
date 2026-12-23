'use client'

import { useState } from 'react'

const PROMPTS = [
  'Why is my answer wrong?',
  'Explain this in simpler words.',
  'What clinical clue did I miss?',
  'Why are the other options incorrect?',
  'High-yield takeaway for my exam',
]

export function MedAIDialog({
  open,
  plan,
  questionId,
  remaining,
  entitled,
  onClose,
  onAsk,
}: {
  open: boolean
  plan: string
  questionId: string
  remaining: number
  entitled: boolean
  onClose: () => void
  onAsk: (text: string) => Promise<string>
}) {
  const [chat, setChat] = useState('')
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  if (!open) return null

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!entitled || !text.trim()) return
    setLoading(true)
  try {
      const reply = await onAsk(text.trim())
      setChat((c) => c + `\n\nYou · ${text}\n\n${reply}`)
      setText('')
    } catch (err) {
      setChat((c) => c + '\n' + (err instanceof Error ? err.message : 'Unavailable'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="medai-sheet" role="dialog" aria-modal="true" aria-labelledby="medai-title">
      <div className="medai-panel">
        <header className="medai-head">
          <h2 id="medai-title" className="pb-auth-title" style={{ fontSize: '1.5rem' }}>
            MedAI
          </h2>
          <button type="button" onClick={onClose} aria-label="Close">
            ×
          </button>
        </header>
        <p className="pb-helper">
          Study support only. Verify clinical details. Keep patient information private.
          {plan !== 'medai' && remaining > 0 && ` ${remaining} free request${remaining === 1 ? '' : 's'} remaining.`}
        </p>
        {entitled && remaining > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
            {PROMPTS.map((p) => (
              <button key={p} type="button" className="pb-button-ghost" onClick={() => setText(p)}>
                {p}
              </button>
            ))}
          </div>
        )}
        <pre className="medai-chat">
          {chat ||
            (entitled
              ? 'Ask about this question.'
              : remaining <= 0
                ? 'You have used your free MedAI requests. Unlock Profbank + MedAI to continue.'
                : 'MedAI is available with the MedAI plan.')}
        </pre>
        <form onSubmit={submit} className="medai-form">
          <textarea
            className="pb-textarea"
            maxLength={400}
            required
            disabled={!entitled || loading}
            placeholder="Ask about this question"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <button
            type="submit"
            className="pb-button-primary pb-button-block"
            disabled={!entitled || loading}
          >
            Ask MedAI
          </button>
        </form>
      </div>
      <button type="button" className="medai-backdrop" aria-label="Close" onClick={onClose} />
    </div>
  )
}