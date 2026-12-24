import { ProfbankLogo } from '@/components/brand/ProfbankLogo'
import Link from 'next/link'

export default function RegisterPage() {
  return (
    <main>
      <div className="pb-auth-shell">
        <div className="pb-auth-card">
          <ProfbankLogo />
          <h1 className="pb-auth-title">Registration is closed</h1>
          <p className="pb-helper">
            Profbank is a private study tool. New accounts cannot be created here.
          </p>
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
