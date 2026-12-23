import Link from 'next/link'

export function GuestConvertCard() {
  return (
    <section className="pb-panel" style={{ marginTop: 20 }}>
      <h2 className="pb-auth-title">Ready to keep practicing?</h2>
      <p className="pb-helper">
        Create your free account to unlock 35 practice questions across all seven question banks,
        save your progress and try MedAI.
      </p>
      <Link href="/register" className="pb-button-primary pb-button-block" style={{ display: 'flex' }}>
        Create free account
      </Link>
      <p style={{ textAlign: 'center', marginTop: 12 }}>
        <Link href="/pricing" className="pb-link">
          View plans
        </Link>
      </p>
    </section>
  )
}