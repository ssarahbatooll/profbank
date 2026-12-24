'use client'

import { LockinDocIcon } from '@/components/brand/LockinDocIcon'
import { useEffect, useState } from 'react'

export function AuthCompleteClient({
  accessToken,
  redirectTo,
  welcomeNew,
  google,
}: {
  accessToken: string
  redirectTo: string
  welcomeNew: boolean
  google: boolean
}) {
  const [error, setError] = useState('')

  useEffect(() => {
    try {
      sessionStorage.setItem('pb', accessToken)
      if (welcomeNew) sessionStorage.setItem('pbWelcome', 'new')
      window.location.replace(redirectTo)
    } catch {
      setError('Could not finish sign-in. Try again from the login page.')
    }
  }, [accessToken, redirectTo, welcomeNew])

  return (
    <main className="pb-auth-shell">
      <div className="pb-auth-card pb-flow" style={{ textAlign: 'center' }}>
        <LockinDocIcon size={56} />
        <h1 className="pb-auth-title">
          {google ? 'Signing in with Google…' : 'Verifying your LockinDoc account…'}
        </h1>
        <p className="pb-helper">
          {google
            ? 'Your Google email is being linked to LockinDoc. You will not need a separate email verification link.'
            : 'Setting up your secure session.'}
        </p>
        {error && <p className="pb-alert" role="alert">{error}</p>}
      </div>
    </main>
  )
}