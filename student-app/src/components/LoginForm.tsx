'use client'

import { GoogleSignInButton } from '@/components/auth/GoogleSignInButton'
import { useState } from 'react'

export function LoginForm() {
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
        body: JSON.stringify({ studentId: fd.get('studentId'), password: fd.get('password') }),
      })
      const d = await r.json()
      if (!r.ok || !d.token) { setError(d.error || 'Could not sign in. Try again.'); return }
      sessionStorage.setItem('pb', d.token)
      window.location.assign((d.redirectTo as string) || '/study')
    } catch { setError('Your connection was interrupted. Check your connection and try again.') }
    finally { setBusy(false) }
  }

  return (
    <>
      <form onSubmit={onSubmit}>
        <label className="pb-label" htmlFor="studentId">
          Student ID or email
        </label>
        <input
          id="studentId"
          name="studentId"
          className="pb-input"
          autoComplete="username"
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
      <p className="pb-helper" style={{ textAlign: 'center', margin: '12px 0' }}>
        or
      </p>
      <GoogleSignInButton />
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
        const id = new FormData(e.currentTarget).get('studentId')
        const r = await fetch('/api/auth/forgot-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ studentId: id }),
        }).then((res) => res.json())
        setMsg(r.message || 'Check your email if an account exists.')
      }}
    >
      <label className="pb-label" htmlFor="forgot-id">
        Student ID
      </label>
      <input id="forgot-id" name="studentId" className="pb-input" required />
      <button type="submit" className="pb-button-ghost">
        Send reset link
      </button>
      {msg && <p className="pb-helper">{msg}</p>}
    </form>
  )
}