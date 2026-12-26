import { LoginForm } from '@/components/LoginForm'
import { LockinDocLogo } from '@/components/brand/LockinDocLogo'
import { ThemeToggle } from '@/components/study/ThemeToggle'

export default function LoginPage() {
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
            LockinDoc is a private study tool. Sign in with the approved account.
          </p>

          <LoginForm />

          <p className="pb-helper" style={{ marginTop: 20 }}>
            Your account works on your phone, tablet and laptop. Log out on shared
            devices when you finish studying.
          </p>
        </div>
      </div>
    </main>
  )
}