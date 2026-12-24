'use client'

import { useState } from 'react'

export function AccountChangePassword() {
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    setError('')
    setMsg('')
    const form = e.currentTarget
    const fd = new FormData(form)
    setBusy(true)
    try {
      const r = await fetch('/api/auth/change-password', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword: fd.get('currentPassword'),
          newPassword: fd.get('newPassword'),
          confirmPassword: fd.get('confirmPassword'),
        }),
      })
      const d = await r.json()
      if (!r.ok || d.error) throw new Error(d.error || 'Could not update the password.')
      form.reset()
      setMsg(d.message || 'Password updated.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not update the password.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="pb-panel pb-flow">
      <h2 className="pb-auth-title">Change password</h2>
      <p className="pb-helper">Use at least 10 characters. This updates the password for this signed-in account.</p>
      <form onSubmit={onSubmit} className="pb-flow">
        <label className="pb-label" htmlFor="current-password">Current password</label>
        <input id="current-password" name="currentPassword" type="password" className="pb-input" autoComplete="current-password" required />
        <label className="pb-label" htmlFor="new-password">New password</label>
        <input id="new-password" name="newPassword" type="password" className="pb-input" autoComplete="new-password" minLength={10} maxLength={72} required />
        <label className="pb-label" htmlFor="confirm-password">Confirm new password</label>
        <input id="confirm-password" name="confirmPassword" type="password" className="pb-input" autoComplete="new-password" minLength={10} maxLength={72} required />
        <button type="submit" className="pb-button-primary" disabled={busy}>
          {busy ? 'Updating…' : 'Update password'}
        </button>
      </form>
      {error && <p className="pb-alert" role="alert">{error}</p>}
      {msg && <p className="pb-helper" role="status">{msg}</p>}
    </section>
  )
}
