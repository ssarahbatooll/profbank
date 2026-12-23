import Link from 'next/link'
import { ProfbankLogo } from '@/components/brand/ProfbankLogo'
import { PageIntro } from '@/components/study/StudyDesign'

export default function PricingPage() {
  return (
    <main>
      <div className="pb-auth-shell pb-register-shell pb-flow" style={{ maxWidth: 850, width: 'min(850px, calc(100% - 32px))' }}>
        <ProfbankLogo href="/" />
        <PageIntro label="Monthly memberships" title="Pricing" description="The same published question bank on both plans. Add MedAI if you want question-specific help with clinical reasoning." />

        <div className="pb-two-col">
        <section className="pb-panel pb-plan pb-flow">
          <p className="pb-eyebrow">Independent study</p>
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
          className="pb-panel pb-plan pb-flow pb-card--accent"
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
        </div>

        <p className="pb-helper">Prices shown are introductory for the first month. Renewal prices and payment availability are shown with your subscription options.</p>
        <div className="pb-actions">
          <Link href="/demo" className="pb-link">
            Try 3 free questions
          </Link>
          <Link href="/" className="pb-link">
            Sign in
          </Link>
        </div>
      </div>
    </main>
  )
}