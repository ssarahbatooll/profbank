'use client'

import { useState } from 'react'

export function LoginForm({ destination = 'study' }: { destination?: 'study' | 'admin' }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    setError('')
    const fd = new FormData(e.currentTarget)
    setBusy(true)
    try {
      const r = await fetch('/api/auth/sign-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          email: fd.get('email'),
          password: fd.get('password'),
          destination,
        }),
      })
      const d = await r.json()
      if (!r.ok || !d.token) { setError(d.error || 'Could not sign in. Try again.'); return }
      sessionStorage.setItem('pb', d.token)
      window.location.assign(d.mustChangePassword ? '/change-password' : ((d.redirectTo as string) || '/study'))
    } catch { setError('Your connection was interrupted. Check your connection and try again.') }
    finally { setBusy(false) }
  }

  return (
    <>
      <form method="post" action="/api/auth/sign-in" onSubmit={onSubmit}>
        {destination === 'admin' && <input type="hidden" name="destination" value="admin" />}
        <label className="pb-label" htmlFor="email">
          Email or Student ID
        </label>
        <input
          id="email"
          name="email"
          type="text"
          className="pb-input"
          autoComplete="username"
          inputMode="email"
          required
        />
        <label className="pb-label" htmlFor="password">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          className="pb-input"
          autoComplete="current-password"
          required
        />
        <button type="submit" className="pb-button-primary pb-button-block" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
      {error && (
        <p className="pb-alert" role="alert">
          {error}
        </p>
      )}
      <ForgotLink />
    </>
  )
}

function ForgotLink() {
  const [open, setOpen] = useState(false)
  const [msg, setMsg] = useState('')
  if (!open)
    return (
      <button type="button" className="pb-button-ghost" onClick={() => setOpen(true)}>
        Forgot password?
      </button>
    )
  return (
    <form
      className="mt-2"
      onSubmit={async (e) => {
        e.preventDefault()
        const email = new FormData(e.currentTarget).get('email')
        const r = await fetch('/api/auth/forgot-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        }).then((res) => res.json())
        setMsg(r.message || 'Check your email if an account exists.')
      }}
    >
      <label className="pb-label" htmlFor="forgot-email">
        Email
      </label>
      <input id="forgot-email" name="email" type="email" className="pb-input" required autoComplete="email" />
      <button type="submit" className="pb-button-ghost">
        Send reset link
      </button>
      {msg && <p className="pb-helper">{msg}</p>}
    </form>
  )
}