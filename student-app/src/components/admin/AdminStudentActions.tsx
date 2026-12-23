'use client'

import { useState } from 'react'

export function AdminStudentActions({ studentId, blocked }: { studentId: string; blocked: boolean }) {
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  async function call(op: string, body: Record<string, unknown>) {
    setBusy(true)
    setMsg('')
    const r = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ op, studentId, ...body }),
    })
    const d = await r.json()
    setBusy(false)
    if (d.error) {
      setMsg(d.error)
      return
    }
    setMsg('Saved.')
    window.location.reload()
  }

  return (
    <section className="pb-panel">
      <h2 className="pb-auth-title">Actions</h2>
      {blocked ? (
        <button
          type="button"
          className="pb-button-primary"
          disabled={busy}
          onClick={() => call('reactivate', { reason: 'Reactivated by administrator' })}
        >
          Reactivate account
        </button>
      ) : (
        <button
          type="button"
          className="pb-button-primary"
          disabled={busy}
          onClick={() => {
            const reason = window.prompt('Reason for suspension?')
            if (reason) call('suspend', { reason })
          }}
        >
          Suspend account
        </button>
      )}
      <div style={{ marginTop: 16 }}>
        <p className="pb-helper">Extend subscription (complimentary)</p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
          {[1, 7, 30].map((days) => (
            <button
              key={days}
              type="button"
              className="pb-button-ghost"
              disabled={busy}
              onClick={() => {
                const reason = window.prompt(`Reason for ${days}-day extension?`)
                if (reason) call('extend', { days, reason, complimentary: true })
              }}
            >
              +{days} days
            </button>
          ))}
        </div>
      </div>
      {msg && <p className="pb-helper">{msg}</p>}
    </section>
  )
}