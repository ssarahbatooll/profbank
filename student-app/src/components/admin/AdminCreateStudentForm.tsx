'use client'

import { useState } from 'react'

export function AdminCreateStudentForm() {
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    const form = e.currentTarget
    const fd = new FormData(form)
    setBusy(true)
    setMsg('')
    const r = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        op: 'create_student',
        fullName: fd.get('fullName'),
        email: fd.get('email'),
        username: fd.get('username'),
        college: fd.get('college'),
        plan: fd.get('plan'),
        password: fd.get('password'),
      }),
    })
    const d = await r.json()
    setBusy(false)
    if (d.error) {
      setMsg(d.error)
      return
    }
    form.reset()
    setMsg('Account created. The student can sign in with that email and password.')
    window.location.reload()
  }

  return (
    <form className="pb-panel pb-flow" onSubmit={onSubmit}>
      <h2>Create student account</h2>
      <p className="pb-helper">New accounts can sign in immediately. Choose Standard for question access without Dr Cat, or Dr Cat for the tutor plan.</p>
      <div className="pb-form-grid">
        <div>
          <label className="pb-label" htmlFor="fullName">Full name</label>
          <input id="fullName" name="fullName" className="pb-input" required minLength={2} />
        </div>
        <div>
          <label className="pb-label" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" className="pb-input" required />
        </div>
        <div>
          <label className="pb-label" htmlFor="username">Username</label>
          <input id="username" name="username" className="pb-input" placeholder="Optional, uses first name" />
        </div>
        <div>
          <label className="pb-label" htmlFor="college">College</label>
          <select id="college" name="college" className="pb-select" defaultValue="DIMC" required>
            <option value="DIMC">DIMC</option>
            <option value="DMC">DMC</option>
          </select>
        </div>
        <div>
          <label className="pb-label" htmlFor="plan">Plan</label>
          <select id="plan" name="plan" className="pb-select" defaultValue="standard" required>
            <option value="standard">Standard</option>
            <option value="medai">Dr Cat</option>
          </select>
        </div>
        <div>
          <label className="pb-label" htmlFor="password">Password</label>
          <input id="password" name="password" type="password" className="pb-input" required minLength={6} maxLength={72} autoComplete="new-password" />
        </div>
      </div>
      <div className="pb-actions">
        <button type="submit" className="pb-button-primary" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
      </div>
      {msg && <p className="pb-helper" role="status">{msg}</p>}
    </form>
  )
}
