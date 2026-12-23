'use client'

import { GoogleSignInButton } from '@/components/auth/GoogleSignInButton'
import { ProfbankLogo } from '@/components/brand/ProfbankLogo'
import Link from 'next/link'
import { useState } from 'react'

export default function RegisterPage() {
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    setError('')
    setOk('')
    const fd = new FormData(e.currentTarget)
    if (fd.get('password') !== fd.get('confirmPassword')) {
      setError('Passwords don’t match. Check both fields and try again.')
      return
    }
    let guestProgress: unknown
    try {
      const raw = localStorage.getItem('pbDemo')
      if (raw) guestProgress = JSON.parse(raw)
    } catch {
      guestProgress = undefined
    }
    const body = {
      email: fd.get('email'),
      password: fd.get('password'),
      confirmPassword: fd.get('confirmPassword'),
      username: fd.get('username'),
      fullName: fd.get('fullName'),
      college: fd.get('college'),
      exam: fd.get('exam'),
      guestProgress,
    }
    setBusy(true)
    try {
    const r = await fetch('/api/auth/sign-up', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const d = await r.json()
    if (!r.ok || d.error) {
      setError(d.error || 'Could not create your account. Try again.')
      return
    }
    if (d.token) {
      sessionStorage.setItem('pb', d.token)
      sessionStorage.setItem('pbWelcome', 'new')
      localStorage.removeItem('pbDemo')
      window.location.href = (d.redirectTo as string) || '/onboarding'
      return
    }
    if (d.redirectTo) {
      window.location.href = String(d.redirectTo)
      return
    }
    setOk(d.message ?? 'Account created. You can sign in.')
    } catch { setError('Your connection was interrupted. Check your connection and try again.') }
    finally { setBusy(false) }
  }

  return (
    <main>
      <div className="pb-auth-shell pb-register-shell">
        <div className="pb-auth-card pb-flow">
          <ProfbankLogo />
          <p className="pb-eyebrow" style={{ marginTop: 20 }}>
            Final year MBBS
          </p>
          <h1 className="pb-auth-title">Create account</h1>
          <p className="pb-helper">Start with 35 practice questions and save your progress as you go.</p>
          <form onSubmit={onSubmit} className="pb-flow">
            <label>Full name<input name="fullName" className="pb-input" required minLength={2} maxLength={80} autoComplete="name" /></label>
            <div className="pb-form-grid">
              <div><label htmlFor="signup-id">Student ID</label><input id="signup-id" name="username" className="pb-input" required pattern="[a-z0-9_]{3,24}" autoComplete="username" autoCapitalize="none" spellCheck={false} aria-describedby="id-hint" /><small id="id-hint">3–24 lowercase letters, numbers, or underscores.</small></div>
              <label>Email<input name="email" type="email" className="pb-input" required autoComplete="email" /></label>
              <div><label htmlFor="signup-password">Password</label><input id="signup-password" name="password" type="password" className="pb-input" required minLength={10} autoComplete="new-password" aria-describedby="password-hint" /><small id="password-hint">At least 10 characters.</small></div>
              <label>Confirm password<input name="confirmPassword" type="password" className="pb-input" required minLength={10} autoComplete="new-password" /></label>
              <label>College<select name="college" className="pb-select" required defaultValue="DIMC"><option value="DIMC">DIMC</option><option value="DMC">DMC</option></select></label>
              <label>Expected exam date<input name="exam" type="date" className="pb-input" required /></label>
            </div>
            <p className="pb-helper">Your college is for your profile and doesn’t change your plan options.</p>
            <button type="submit" className="pb-button-primary pb-button-block" disabled={busy}>
              {busy ? 'Creating account…' : 'Create my account'}
            </button>
          </form>
          <p className="pb-helper" style={{ textAlign: 'center', margin: '12px 0' }}>or</p>
          <GoogleSignInButton label="Sign up with Google" />
          {error && (
            <p className="pb-alert" role="alert">
              {error}
            </p>
          )}
          {ok && <p className="pb-helper">{ok}</p>}
          <p className="pb-helper" style={{ marginTop: 24, textAlign: 'center' }}>
            <Link href="/" className="pb-link">
              Back to sign in
            </Link>
          </p>
        </div>
      </div>
    </main>
  )
}