'use client'

import { AccountChangePassword } from '@/components/study/AccountChangePassword'
import { LockinDocLogo } from '@/components/brand/LockinDocLogo'
import Link from 'next/link'
import { useEffect, useState } from 'react'

export default function ChangePasswordPage() {
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    void (async () => {
      const sessionRes = await fetch('/api/auth/session', { credentials: 'include' })
      const session = await sessionRes.json()
      if (sessionRes.status === 503) {
        setError('Connection problem. Refresh to change your password.')
        return
      }
      if (!session.ok) {
        window.location.replace('/')
        return
      }
      setReady(true)
    })().catch(() => setError('Sign in again to change your password.'))
  }, [])

  return (
    <main>
      <div className="pb-auth-shell pb-register-shell">
        <div className="pb-auth-card pb-flow">
          <LockinDocLogo />
          <p className="pb-eyebrow" style={{ marginTop: 20 }}>Account</p>
          <h1 className="pb-auth-title">Change your password</h1>
          {error && <p className="pb-alert" role="alert">{error}</p>}
          {ready ? <AccountChangePassword /> : <p className="pb-helper">Checking your session…</p>}
          {ready && (
            <p className="pb-helper">
              <Link className="pb-link" href="/study">Back to LockinDoc</Link>
            </p>
          )}
        </div>
      </div>
    </main>
  )
}
