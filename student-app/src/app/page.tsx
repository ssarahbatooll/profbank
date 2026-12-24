import { LoginForm } from '@/components/LoginForm'
import { ProfbankLogo } from '@/components/brand/ProfbankLogo'

export default function LoginPage() {
  return (
    <main>
      <div className="pb-auth-shell">
        <div className="pb-auth-card">
          <ProfbankLogo />
          <p className="pb-eyebrow" style={{ marginTop: 20 }}>
            Final year MBBS
          </p>
          <h1 className="pb-auth-title">Sign in</h1>
          <p className="pb-helper" style={{ marginBottom: 8 }}>
            Profbank is a private study tool. Sign in with the approved account.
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