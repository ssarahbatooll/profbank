'use client'

import { useState } from 'react'

type Item = {
  id: string
  subject: string
  topic: string
  stem: string
  choices: string[]
  answer: number
  why: string
  ref: string
  active: boolean
  demo: boolean
}

export function QuestionEditorForm({ item }: { item: Item }) {
  const [stem, setStem] = useState(item.stem)
  const [choices, setChoices] = useState(item.choices.join('\n'))
  const [answer, setAnswer] = useState(item.answer)
  const [why, setWhy] = useState(item.why)
  const [ref, setRef] = useState(item.ref)
  const [active, setActive] = useState(item.active)
  const [demo, setDemo] = useState(item.demo)
  const [reason, setReason] = useState('')
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  async function save(e: React.FormEvent) {
    e.preventDefault()
    setErr('')
    setMsg('')
    const list = choices
      .split('\n')
      .map((c) => c.trim())
      .filter(Boolean)
    if (list.length < 3) {
      setErr('Enter at least three choices (one per line).')
      return
    }
    if (!reason.trim()) {
      setErr('Add a short reason for the audit log.')
      return
    }
    const r = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        op: 'update_question',
        itemId: item.id,
        reason: reason.trim(),
        patch: { stem, choices: list, answer, why, ref, active, demo },
      }),
    })
    const d = await r.json()
    if (d.error) {
      setErr(d.error)
      return
    }
    setMsg('Saved. Revision stored in pb_item_revisions.')
  }

  return (
    <form onSubmit={save} className="pb-panel" style={{ marginTop: 16 }}>
      <p className="pb-eyebrow">
        {item.subject} · {item.topic} · {item.id}
      </p>
      <label className="pb-label">Stem</label>
      <textarea className="pb-input" rows={4} value={stem} onChange={(e) => setStem(e.target.value)} required />
      <label className="pb-label">Choices (one per line)</label>
      <textarea className="pb-input" rows={5} value={choices} onChange={(e) => setChoices(e.target.value)} required />
      <label className="pb-label">Correct option index (0-based)</label>
      <input
        type="number"
        className="pb-input"
        min={0}
        max={4}
        value={answer}
        onChange={(e) => setAnswer(Number(e.target.value))}
      />
      <label className="pb-label">Explanation</label>
      <textarea className="pb-input" rows={3} value={why} onChange={(e) => setWhy(e.target.value)} required />
      <label className="pb-label">Reference</label>
      <input className="pb-input" value={ref} onChange={(e) => setRef(e.target.value)} required />
      <label className="pb-label" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
        Published (active)
      </label>
      <label className="pb-label" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <input type="checkbox" checked={demo} onChange={(e) => setDemo(e.target.checked)} />
        Demo pool eligible
      </label>
      <label className="pb-label">Audit reason</label>
      <input
        className="pb-input"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="e.g. Clinical review correction"
        required
      />
      <button type="submit" className="pb-button-primary" style={{ marginTop: 12 }}>
        Save changes
      </button>
      {err && (
        <p className="pb-alert" role="alert">
          {err}
        </p>
      )}
      {msg && <p className="pb-helper">{msg}</p>}
    </form>
  )
}