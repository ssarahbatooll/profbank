'use client'

import { ProfbankLogo } from '@/components/brand/ProfbankLogo'
import Link from 'next/link'
import { useState } from 'react'

export default function RegisterPage() {
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setOk('')
    const fd = new FormData(e.currentTarget)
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
    const r = await fetch('/api/auth/sign-up', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const d = await r.json()
    if (d.error) {
      setError(d.error)
      return
    }
    if (d.token) {
      sessionStorage.setItem('pb', d.token)
      localStorage.removeItem('pbDemo')
      window.location.href = (d.redirectTo as string) || '/onboarding'
      return
    }
    setOk(d.message ?? 'Account created. You can sign in.')
  }

  return (
    <main>
      <div className="pb-auth-shell">
        <div className="pb-auth-card">
          <ProfbankLogo />
          <p className="pb-eyebrow" style={{ marginTop: 20 }}>
            Final year MBBS
          </p>
          <h1 className="pb-auth-title">Create account</h1>
          <form onSubmit={onSubmit}>
            <label className="pb-label">Full name</label>
            <input name="fullName" className="pb-input" required minLength={2} />
            <label className="pb-label">Username (your Student ID)</label>
            <input
              name="username"
              className="pb-input"
              required
              pattern="[a-z0-9_]{3,24}"
            />
            <label className="pb-label">Email</label>
            <input name="email" type="email" className="pb-input" required />
            <label className="pb-label">Password</label>
            <input name="password" type="password" className="pb-input" required minLength={10} />
            <label className="pb-label">Confirm password</label>
            <input
              name="confirmPassword"
              type="password"
              className="pb-input"
              required
              minLength={10}
            />
            <label className="pb-label">College</label>
            <select name="college" className="pb-select" required defaultValue="DIMC">
              <option value="DIMC">DIMC</option>
              <option value="DMC">DMC</option>
            </select>
            <p className="pb-helper" style={{ marginTop: 4, marginBottom: 12 }}>
              College is for your profile only. After registering you can choose Profbank or Profbank +
              MedAI on the pricing page — either college can buy either plan.
            </p>
            <label className="pb-label">Expected exam date</label>
            <input name="exam" type="date" className="pb-input" required />
            <button type="submit" className="pb-button-primary pb-button-block">
              Register
            </button>
          </form>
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