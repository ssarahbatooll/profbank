'use client'

import { useState } from 'react'

const STATUSES = ['under_review', 'awaiting_correction', 'resolved', 'dismissed'] as const

export function ReportQueueActions({ reportId, status }: { reportId: string; status: string }) {
  const [next, setNext] = useState<string>(status === 'new' ? 'under_review' : status)
  const [notes, setNotes] = useState('')
  const [msg, setMsg] = useState('')

  async function save() {
    const r = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        op: 'report_status',
        reportId,
        status: next,
        resolutionNotes: notes,
      }),
    })
    const d = await r.json()
    if (d.error) alert(d.error)
    else {
      setMsg('Updated')
      window.location.reload()
    }
  }

  if (status === 'resolved' || status === 'dismissed') {
    return <span className="pb-helper">{status}</span>
  }

  return (
    <div style={{ minWidth: 200 }}>
      <select className="pb-select" value={next} onChange={(e) => setNext(e.target.value)}>
        <option value="new">new</option>
        {STATUSES.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
      <input
        className="pb-input"
        placeholder="Resolution notes"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        style={{ marginTop: 4 }}
      />
      <button type="button" className="pb-button-ghost" style={{ marginTop: 4 }} onClick={save}>
        Save
      </button>
      {msg && <span className="pb-helper"> {msg}</span>}
    </div>
  )
}