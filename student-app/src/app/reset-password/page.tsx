'use client'

import { LockinDocLogo } from '@/components/brand/LockinDocLogo'
import Link from 'next/link'
import { useEffect, useState } from 'react'

function recoveryFromLocation() {
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  const query = new URLSearchParams(window.location.search)
  return {
    accessToken: hash.get('access_token') || query.get('access_token') || '',
    code: query.get('code') || '',
  }
}

export default function ResetPasswordPage() {
  const [accessToken, setAccessToken] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const recovery = recoveryFromLocation()
    setAccessToken(recovery.accessToken)
    setCode(recovery.code)
    if (!recovery.accessToken && !recovery.code) {
      setError('Open the reset link from your email to choose a new password.')
    }
    setReady(true)
  }, [])

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    setError('')
    setMsg('')
    const fd = new FormData(e.currentTarget)
    setBusy(true)
    try {
      const r = await fetch('/api/auth/reset-password', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accessToken,
          code,
          newPassword: fd.get('newPassword'),
          confirmPassword: fd.get('confirmPassword'),
        }),
      })
      const d = await r.json()
      if (!r.ok || d.error) throw new Error(d.error || 'Could not update the password.')
      setMsg(d.message || 'Password updated. Sign in with the new password.')
      window.setTimeout(() => { window.location.href = '/' }, 1200)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not update the password.')
    } finally {
      setBusy(false)
    }
  }

  const canReset = Boolean(accessToken || code)

  return (
    <main>
      <div className="pb-auth-shell pb-register-shell">
        <div className="pb-auth-card pb-flow">
          <LockinDocLogo />
          <p className="pb-eyebrow" style={{ marginTop: 20 }}>Account</p>
          <h1 className="pb-auth-title">Choose a new password</h1>
          <p className="pb-helper">Allowlisted LockinDoc accounts can set a new password from the email reset link.</p>
          {ready && canReset && (
            <form onSubmit={onSubmit} className="pb-flow">
              <label className="pb-label" htmlFor="reset-new-password">New password</label>
              <input id="reset-new-password" name="newPassword" type="password" className="pb-input" autoComplete="new-password" minLength={10} maxLength={72} required />
              <label className="pb-label" htmlFor="reset-confirm-password">Confirm new password</label>
              <input id="reset-confirm-password" name="confirmPassword" type="password" className="pb-input" autoComplete="new-password" minLength={10} maxLength={72} required />
              <button type="submit" className="pb-button-primary pb-button-block" disabled={busy}>
                {busy ? 'Updating…' : 'Update password'}
              </button>
            </form>
          )}
          {error && <p className="pb-alert" role="alert">{error}</p>}
          {msg && <p className="pb-helper" role="status">{msg}</p>}
          <p className="pb-helper"><Link className="pb-link" href="/">Back to sign in</Link></p>
        </div>
      </div>
    </main>
  )
}
