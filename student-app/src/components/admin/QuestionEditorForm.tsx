'use client'

import { useState } from 'react'
import { Save } from 'lucide-react'
import { plainInline } from '@/lib/rich-content'
import { RichFieldEditor } from './RichFieldEditor'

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
  const [busy, setBusy] = useState(false)
  const options = choices.split('\n').map((c) => c.trim()).filter(Boolean)

  const context = `Question: ${stem}\nChoices:\n${choices}\nCorrect choice: ${options[answer] ?? ''}`

  async function save(e: React.FormEvent) {
    e.preventDefault()
    setErr('')
    setMsg('')
    if (busy) return
    const list = options
    if (list.length < 3) {
      setErr('Enter at least three choices (one per line).')
      return
    }
    if (!reason.trim()) {
      setErr('Add a short reason for the audit log.')
      return
    }
    if (answer >= list.length) {
      setErr('Choose the correct option from the current answer list.')
      return
    }
    setBusy(true)
    try {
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
    if (!r.ok || d.error) {
      setErr(d.error || 'Could not save your changes.')
      return
    }
    setReason('')
    setMsg('Changes saved to the question’s revision history.')
    } catch { setErr('Connection interrupted. Your edits are still in this form.') }
    finally { setBusy(false) }
  }

  return (
    <form onSubmit={save} className="pb-panel pb-flow">
      <p className="pb-eyebrow">
        {item.subject} · {item.topic} · {item.id}
      </p>
      <RichFieldEditor label="Question stem" field="stem" rows={4} value={stem} onChange={setStem} context={context} />
      <RichFieldEditor label="Choices (one per line)" field="choices" rows={5} value={choices} onChange={setChoices} context={context} />
      <label>Correct option<select className="pb-select" value={answer < options.length ? String(answer) : ''} required onChange={(e) => setAnswer(Number(e.target.value))}>
        <option value="" disabled>Select the correct option</option>
        {options.map((text, i) => <option value={i} key={i}>{String.fromCharCode(65 + i)}. {plainInline(text)}</option>)}
      </select></label>
      <RichFieldEditor label="Explanation" field="why" rows={8} value={why} onChange={setWhy} context={context} />
      <label>Reference<input className="pb-input" value={ref} onChange={(e) => setRef(e.target.value)} required /></label>
      <label className="pb-label" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
        Published (active)
      </label>
      <label className="pb-label" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <input type="checkbox" checked={demo} onChange={(e) => setDemo(e.target.checked)} />
        Demo pool eligible
      </label>
      <label>Audit reason
      <input
        className="pb-input"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="e.g. Clinical review correction"
        required
      /></label>
      <button type="submit" className="pb-button-primary" disabled={busy}>
        <Save aria-hidden="true" />{busy ? 'Saving…' : 'Save changes'}
      </button>
      {err && (
        <p className="pb-alert" role="alert">
          {err}
        </p>
      )}
      {msg && <p className="pb-helper" role="status">{msg}</p>}
    </form>
  )
}