import { LoginForm } from '@/components/LoginForm'
import { ProfbankLogo } from '@/components/brand/ProfbankLogo'
import Link from 'next/link'

export default function LoginPage() {
  return (
    <main>
      <div className="pb-auth-shell">
        <div className="pb-auth-card">
          <ProfbankLogo />
          <p className="pb-eyebrow" style={{ marginTop: 20 }}>
            Final year MBBS
          </p>
          <h1 className="pb-auth-title">Student login</h1>
          <p className="pb-helper" style={{ marginBottom: 8 }}>
            Sign in with the Student ID and password you chose when you registered.
          </p>

          <LoginForm />

          <p className="pb-helper" style={{ marginTop: 20 }}>
            Your account works on your phone, tablet and laptop. Log out on shared
            devices when you finish studying.
          </p>

          <p className="pb-helper" style={{ marginTop: 24, textAlign: 'center' }}>
            <Link href="/demo" className="pb-link">
              Try 3 free questions
            </Link>
            {' · '}
            <Link href="/register" className="pb-link">
              Create account
            </Link>
          </p>
        </div>
      </div>
    </main>
  )
}