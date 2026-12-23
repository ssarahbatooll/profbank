'use client'

import { useState } from 'react'

const CATEGORIES = [
  { value: 'incorrect_answer', label: 'Incorrect answer key' },
  { value: 'incorrect_explanation', label: 'Incorrect explanation' },
  { value: 'typo', label: 'Typo or formatting' },
  { value: 'ambiguous', label: 'Ambiguous wording' },
  { value: 'outdated', label: 'Outdated content' },
  { value: 'other', label: 'Other' },
]

export function ReportQuestionDialog({
  questionId,
  open,
  onClose,
  onSubmit,
}: {
  questionId: string
  open: boolean
  onClose: () => void
  onSubmit: (category: string, comment: string) => Promise<void>
}) {
  const [category, setCategory] = useState('incorrect_answer')
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  if (!open) return null

  async function send(e: React.FormEvent) {
    e.preventDefault()
    setErr('')
    if (!comment.trim()) {
      setErr('Add a short description for the editors.')
      return
    }
    setBusy(true)
    try {
      await onSubmit(category, comment.trim())
      setComment('')
      onClose()
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : 'Could not send report')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="pb-modal-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(20,47,43,0.45)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 50,
        padding: 16,
      }}
    >
      <form
        className="pb-auth-card"
        style={{ maxWidth: 440, width: '100%' }}
        onClick={(e) => e.stopPropagation()}
        onSubmit={send}
      >
        <h2 className="pb-auth-title">Report question</h2>
        <p className="pb-helper">ID · {questionId}</p>
        <label className="pb-label">Issue type</label>
        <select className="pb-select" value={category} onChange={(e) => setCategory(e.target.value)}>
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
        <label className="pb-label">Details</label>
        <textarea
          className="pb-input"
          rows={4}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={2000}
          required
        />
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          <button type="submit" className="pb-button-primary" disabled={busy}>
            Send to editors
          </button>
          <button type="button" className="pb-button-ghost" onClick={onClose}>
            Cancel
          </button>
        </div>
        {err && (
          <p className="pb-alert" role="alert">
            {err}
          </p>
        )}
      </form>
    </div>
  )
}