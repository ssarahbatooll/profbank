import Link from 'next/link'
import { ProfbankLogo } from '@/components/brand/ProfbankLogo'

export default function PricingPage() {
  return (
    <main>
      <div className="pb-auth-shell" style={{ maxWidth: 720, width: 'min(720px, calc(100% - 32px))' }}>
        <ProfbankLogo href="/" />
        <p className="pb-eyebrow" style={{ marginTop: 24 }}>
          Subscriptions
        </p>
        <h1 className="pb-page-title" style={{ marginTop: 8 }}>
          Pricing
        </h1>
        <p className="pb-helper">
          First-month introductory prices. Renewal amounts are configured before live checkout and
          shown clearly at payment.
        </p>

        <section className="pb-panel" style={{ marginTop: 24 }}>
          <h2 className="pb-auth-title">Profbank</h2>
          <p className="pb-page-title" style={{ fontSize: '1.75rem', margin: '8px 0' }}>
            Rs. 1,000
          </p>
          <p className="pb-helper">First month</p>
          <ul className="pb-helper">
            <li>Complete published question bank</li>
            <li>All seven question banks</li>
            <li>Standard explanations</li>
            <li>Unlimited practice (paid)</li>
            <li>Timed examinations, planner, notes, flashcards, community</li>
          </ul>
          <Link href="/register" className="pb-button-primary" style={{ display: 'inline-flex' }}>
            Unlock Profbank
          </Link>
        </section>

        <section
          className="pb-panel"
          style={{ marginTop: 16, borderTop: '4px solid var(--pb-primary)' }}
        >
          <p className="pb-eyebrow">Includes MedAI</p>
          <h2 className="pb-auth-title">Profbank + MedAI</h2>
          <p className="pb-page-title" style={{ fontSize: '1.75rem', margin: '8px 0' }}>
            Rs. 2,500
          </p>
          <p className="pb-helper">First month</p>
          <ul className="pb-helper">
            <li>Everything in Profbank</li>
            <li>Personalized AI explanations on the question you are studying</li>
            <li>Clinical reasoning and revision support (configured usage limits)</li>
          </ul>
          <Link href="/register" className="pb-button-primary" style={{ display: 'inline-flex' }}>
            Unlock Profbank + MedAI
          </Link>
        </section>

        <p className="pb-helper" style={{ marginTop: 24 }}>
          Already on Profbank standard? A MedAI upgrade paying the applicable price difference is
          planned for checkout — see product decisions log.
        </p>
        <p style={{ marginTop: 16 }}>
          <Link href="/demo" className="pb-link">
            Try 3 free questions
          </Link>
          {' · '}
          <Link href="/" className="pb-link">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  )
}