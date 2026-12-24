import { LoginForm } from '@/components/LoginForm'
import { LockinDocLogo } from '@/components/brand/LockinDocLogo'
import Link from 'next/link'
import { getAdminContext } from '@/server/admin/context'
import { redirect } from 'next/navigation'

export default async function AdminLoginPage() {
  const ctx = await getAdminContext()
  if (ctx) redirect('/admin/dashboard')

  return (
    <main>
      <div className="pb-auth-shell">
        <div className="pb-auth-card">
          <LockinDocLogo />
          <p className="pb-eyebrow" style={{ marginTop: 20 }}>
            Administration
          </p>
          <h1 className="pb-auth-title">Administrator sign in</h1>
          <p className="pb-helper" style={{ marginBottom: 8 }}>
            Sign in with your <strong>email</strong> or <strong>Student ID</strong> (username on
            your profile) and password. Staff roles open the admin dashboard after sign-in.
          </p>
          <LoginForm destination="admin" />
          <p className="pb-helper" style={{ marginTop: 24, textAlign: 'center' }}>
            <Link href="/" className="pb-link">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </main>
  )
}