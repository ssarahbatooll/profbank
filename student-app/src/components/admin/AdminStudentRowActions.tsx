'use client'

import { useState } from 'react'

export function AdminStudentRowActions({
  studentId,
  plan,
  name,
}: {
  studentId: string
  plan: string
  name: string
}) {
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)

  async function call(op: string, body: Record<string, unknown> = {}) {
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
      return false
    }
    return true
  }

  return (
    <div className="pb-student-actions">
      {plan !== 'medai' && (
        <button
          type="button"
          className="pb-button-ghost"
          disabled={busy}
          onClick={async () => {
            if (!window.confirm(`Upgrade ${name} from Standard to Dr Cat?`)) return
            if (await call('upgrade_drcat')) window.location.reload()
          }}
        >
          Upgrade to Dr Cat
        </button>
      )}
      <button
        type="button"
        className="pb-button-ghost"
        disabled={busy}
        onClick={() => setResetOpen((open) => !open)}
      >
        Reset password
      </button>
      {resetOpen && (
        <form
          className="pb-student-reset"
          onSubmit={async (e) => {
            e.preventDefault()
            const fd = new FormData(e.currentTarget)
            const password = String(fd.get('password') ?? '')
            if (await call('reset_password', { password })) {
              setResetOpen(false)
              setMsg('Password updated.')
            }
          }}
        >
          <label className="pb-label" htmlFor={`reset-${studentId}`}>New password</label>
          <input
            id={`reset-${studentId}`}
            name="password"
            type="password"
            className="pb-input"
            required
            minLength={6}
            maxLength={72}
            autoComplete="new-password"
          />
          <button type="submit" className="pb-button-primary" disabled={busy}>Save password</button>
        </form>
      )}
      {msg && <p className="pb-helper" role="status">{msg}</p>}
    </div>
  )
}
