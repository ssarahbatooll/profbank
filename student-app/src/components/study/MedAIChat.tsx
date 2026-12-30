'use client'

import { plainInline } from '@/lib/rich-content'
import { Send, Sparkles } from 'lucide-react'
import { useState } from 'react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { PageIntro } from './StudyDesign'
import type { Question } from './Practice'

export function MedAIChat({
  question,
  entitled,
  remaining,
  onAsk,
}: {
  question?: Question | null
  entitled: boolean
  remaining?: number
  onAsk: (
    text: string,
    history: { role: 'user' | 'assistant'; content: string }[],
  ) => Promise<string>
}) {
  const [chat, setChat] = useState<{ prompt: string; reply: string }[]>([])
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const prompt = text.trim()
    if (!entitled || !prompt || loading) return
    setLoading(true)
    setError('')
    try {
      const history = chat.flatMap((turn) => [
        { role: 'user' as const, content: turn.prompt },
        { role: 'assistant' as const, content: turn.reply },
      ])
      const reply = await onAsk(prompt, history)
      setChat((current) => [...current, { prompt, reply }])
      setText('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Dr Cat could not respond. Try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="pb-medai-page">
      <PageIntro
        label="Dr Cat"
        title="Ask Dr Cat"
        description="Ask any study question. If a LockinDoc question is open, Dr Cat reads that question and the related bank items before explaining."
      />
      {question && (
        <details className="pb-panel pb-details" open>
          <summary>
            {question.subject} · {question.topic}
          </summary>
          <p>{plainInline(question.stem)}</p>
        </details>
      )}
      {remaining !== undefined && (
        <p className="pb-badge">
          {remaining} {remaining === 1 ? 'request' : 'requests'} remaining · rolling 30-day allowance
        </p>
      )}
      {!entitled && (
        <div className="pb-callout">
          <p>Dr Cat is not available on this account right now.</p>
        </div>
      )}
      <div className="pb-panel pb-medai-page__log" role="log" aria-label="Dr Cat conversation" aria-live="polite">
        {!chat.length && (
          <p className="pb-helper">
            Try “Explain this question”, “Why is the other option wrong?”, or any topic from the bank.
          </p>
        )}
        {chat.map(({ prompt, reply }, index) => (
          <section key={index} className="pb-medai-turn pb-flow">
            <p className="pb-medai-prompt">
              <strong>You</strong>
              <br />
              {prompt}
            </p>
            <div className="pb-medai-content">
              <Markdown
                skipHtml
                remarkPlugins={[remarkGfm]}
                disallowedElements={['img', 'a', 'h1', 'h2']}
                unwrapDisallowed
                components={{
                  table: ({ children }) => (
                    <div className="pb-table-scroll" tabIndex={0} role="region" aria-label="Explanation table">
                      <table>{children}</table>
                    </div>
                  ),
                }}
              >
                {reply}
              </Markdown>
            </div>
          </section>
        ))}
        {loading && (
          <p className="pb-medai-wait">
            <Sparkles size={16} aria-hidden="true" /> Reading the question and preparing an explanation…
          </p>
        )}
        {error && (
          <p role="alert" className="pb-alert">
            {error}
          </p>
        )}
      </div>
      <form onSubmit={submit} className="pb-panel pb-medai-compose pb-flow">
        <label htmlFor="pb-medai-page-input">Your question</label>
        <textarea
          id="pb-medai-page-input"
          className="pb-textarea"
          rows={3}
          maxLength={2000}
          required
          disabled={!entitled || loading}
          placeholder={question ? 'Ask anything about this question or a related topic' : 'Ask any medical study question'}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <div className="pb-actions pb-end">
          <span className="pb-helper">Study explanations only. No patient information.</span>
          <button type="submit" className="pb-button-primary" disabled={!entitled || loading || !text.trim()}>
            <Send aria-hidden="true" />
            {loading ? 'Asking…' : 'Ask Dr Cat'}
          </button>
        </div>
      </form>
    </section>
  )
}
