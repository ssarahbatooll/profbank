'use client'

import { ProfbankLogo } from '@/components/brand/ProfbankLogo'
import { useEffect, useState } from 'react'

export default function CompleteProfilePage() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    void (async () => {
      const session = await fetch('/api/auth/session', { credentials: 'include' }).then((r) => r.json())
      if (!session.ok) {
        window.location.replace('/')
        return
      }
      if (session.accessToken) sessionStorage.setItem('pb', session.accessToken)
      fetch('/api/auth/profile', { credentials: 'include' })
      .then((r) => r.json())
      .then((d) => {
        if (d.error) throw new Error(d.error)
        if (d.profileComplete) {
          window.location.replace('/onboarding')
          return
        }
        setEmail(d.email ?? '')
      })
      .catch(() => setError('Sign in again to finish your Profbank profile.'))
    })()
  }, [])

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    setError('')
    setBusy(true)
    const fd = new FormData(e.currentTarget)
    try {
      const r = await fetch('/api/auth/complete-profile', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: fd.get('username'),
          fullName: fd.get('fullName'),
          college: fd.get('college'),
          exam: fd.get('exam'),
        }),
      })
      const d = await r.json()
      if (!r.ok || d.error) {
        setError(d.error || 'Could not save your profile.')
        return
      }
      sessionStorage.setItem('pbWelcome', 'new')
      window.location.href = d.redirectTo || '/onboarding'
    } catch {
      setError('Connection error. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main>
      <div className="pb-auth-shell pb-register-shell">
        <div className="pb-auth-card pb-flow">
          <ProfbankLogo />
          <p className="pb-eyebrow" style={{ marginTop: 20 }}>
            One more step
          </p>
          <h1 className="pb-auth-title">Complete your Profbank profile</h1>
          <p className="pb-helper">
            Google verified your email{email ? ` (${email})` : ''}. Choose your Student ID and exam details to
            finish setting up your account.
          </p>
          <form onSubmit={onSubmit} className="pb-flow">
            <label>
              Full name
              <input name="fullName" className="pb-input" required minLength={2} maxLength={80} autoComplete="name" />
            </label>
            <label>
              Student ID
              <input
                name="username"
                className="pb-input"
                required
                pattern="[a-z0-9_]{3,24}"
                autoComplete="username"
                autoCapitalize="none"
              />
            </label>
            <div className="pb-form-grid">
              <label>
                College
                <select name="college" className="pb-select" required defaultValue="DIMC">
                  <option value="DIMC">DIMC</option>
                  <option value="DMC">DMC</option>
                </select>
              </label>
              <label>
                Exam date
                <input name="exam" type="date" className="pb-input" required />
              </label>
            </div>
            <button type="submit" className="pb-button-primary pb-button-block" disabled={busy}>
              {busy ? 'Saving…' : 'Continue to Profbank'}
            </button>
          </form>
          {error && <p className="pb-alert" role="alert">{error}</p>}
        </div>
      </div>
    </main>
  )
}