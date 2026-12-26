'use client'

import { LockinDocLogo } from '@/components/brand/LockinDocLogo'
import { useEffect, useState } from 'react'

export default function CompleteProfilePage() {
  const [email, setEmail] = useState('')
  const [fullName, setFullName] = useState('')
  const [college, setCollege] = useState('DIMC')
  const [exam, setExam] = useState('2027-02-01')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    void (async () => {
      const sessionRes = await fetch('/api/auth/session', { credentials: 'include' })
      const session = await sessionRes.json()
      if (sessionRes.status === 503) {
        setError('Connection problem. Refresh to finish your profile.')
        return
      }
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
        if (d.fullName) setFullName(String(d.fullName))
        if (d.college === 'DMC' || d.college === 'DIMC') setCollege(d.college)
        if (d.exam) setExam(String(d.exam).slice(0, 10))
      })
      .catch(() => setError('Sign in again to finish your LockinDoc profile.'))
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
          <LockinDocLogo />
          <p className="pb-eyebrow" style={{ marginTop: 20 }}>
            One more step
          </p>
          <h1 className="pb-auth-title">Complete your LockinDoc profile</h1>
          <p className="pb-helper">
            {email ? `Signed in as ${email}. ` : ''}Add your name, college, and exam date to start studying.
            Your progress will stay saved on this account.
          </p>
          <form onSubmit={onSubmit} className="pb-flow">
            <label>
              Full name
              <input name="fullName" className="pb-input" required minLength={2} maxLength={80} autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </label>
            <div className="pb-form-grid">
              <label>
                College
                <select name="college" className="pb-select" required value={college} onChange={(e) => setCollege(e.target.value)}>
                  <option value="DIMC">DIMC</option>
                  <option value="DMC">DMC</option>
                </select>
              </label>
              <label>
                Exam date
                <input name="exam" type="date" className="pb-input" required value={exam} onChange={(e) => setExam(e.target.value)} />
              </label>
            </div>
            <button type="submit" className="pb-button-primary pb-button-block" disabled={busy}>
              {busy ? 'Saving…' : 'Continue to LockinDoc'}
            </button>
          </form>
          {error && <p className="pb-alert" role="alert">{error}</p>}
        </div>
      </div>
    </main>
  )
}