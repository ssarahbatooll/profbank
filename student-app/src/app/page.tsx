import { LoginForm } from '@/components/LoginForm'
import { LockinDocLogo } from '@/components/brand/LockinDocLogo'
import { ThemeToggle } from '@/components/study/ThemeToggle'
import { loadPbProfile, redirectAfterAuth } from '@/server/auth-finalize'
import { requireLockinDocSessionDetailed } from '@/server/require-session'
import { redirect } from 'next/navigation'

export default async function LoginPage() {
  const session = await requireLockinDocSessionDetailed()
  if (session.ok) {
    const profile = await loadPbProfile(session.userId)
    if (!profile?.blocked) {
      if (profile) redirect(redirectAfterAuth(profile))
      redirect('/study')
    }
  } else if (session.code === 'SESSION_UNAVAILABLE') {
    redirect('/study')
  }

  return (
    <main>
      <div className="pb-auth-shell">
        <div className="pb-auth-card">
          <div className="pb-auth-brand">
            <LockinDocLogo />
            <ThemeToggle />
          </div>
          <p className="pb-eyebrow" style={{ marginTop: 20 }}>
            Final year MBBS
          </p>
          <h1 className="pb-auth-title">Sign in</h1>
          <p className="pb-helper" style={{ marginBottom: 8 }}>
            LockinDoc is a private study tool. Sign in with your email or Student ID.
          </p>

          <LoginForm />

          <p className="pb-helper" style={{ marginTop: 20 }}>
            You stay signed in on this phone, tablet or laptop until you sign out.
            Your answers stay saved on your account.
          </p>
        </div>
      </div>
    </main>
  )
}
