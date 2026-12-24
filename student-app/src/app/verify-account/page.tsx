import Link from 'next/link'
import { LockinDocLogo } from '@/components/brand/LockinDocLogo'

type Props = {
  searchParams: Promise<{ status?: string; message?: string; check?: string }>
}

export default async function VerifyAccountPage({ searchParams }: Props) {
  const params = await searchParams
  const status = params.status ?? params.check ?? 'info'
  const message = params.message ?? ''

  const title =
    status === 'email_sent'
      ? 'Check your inbox'
      : status === 'verified'
        ? 'Your LockinDoc account is verified'
        : status === 'error'
          ? 'We could not verify your account'
          : 'Verify your LockinDoc account'

  const body =
    status === 'email_sent'
      ? 'We sent a secure link to the email you used at registration. Open it to activate your LockinDoc account. The message may take a minute to arrive.'
      : status === 'verified'
        ? 'You can sign in and open your study space.'
        : status === 'error'
          ? message || 'Something went wrong during sign-in. Try again or use email and password.'
          : 'LockinDoc uses your email only for account access and important study notices—not generic Supabase branding in the app. If you registered with a password, use the link we email you; if you use Google, your account is verified when Google sign-in succeeds.'

  return (
    <main>
      <div className="pb-auth-shell">
        <div className="pb-auth-card pb-flow">
          <LockinDocLogo />
          <p className="pb-eyebrow" style={{ marginTop: 20 }}>
            Account security
          </p>
          <h1 className="pb-auth-title">{title}</h1>
          <p className="pb-helper">{body}</p>
          <div className="pb-actions" style={{ justifyContent: 'center' }}>
            <Link href="/" className="pb-button-primary">
              Back to sign in
            </Link>
            <Link href="/register" className="pb-button-ghost">
              Registration is closed
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}