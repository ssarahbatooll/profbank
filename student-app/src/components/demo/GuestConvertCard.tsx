import Link from 'next/link'
import { ArrowRight, BookOpen } from 'lucide-react'

export function GuestConvertCard({ correct, answered }: { correct: number; answered: number }) {
  return (
    <section className="pb-panel pb-flow">
      <span className="pb-icon-tile"><BookOpen aria-hidden="true" /></span>
      <p className="pb-eyebrow">Guest preview complete</p>
      <h2>Ready to keep practicing?</h2>
      <p>{answered ? `${correct} of ${answered} submitted answers correct.` : 'You’ve seen the preview questions. Your next round is waiting.'}</p>
      <p className="pb-helper">
        Create your free account to unlock 35 practice questions across all seven question banks,
        save your progress and try Dr Cat.
      </p>
      <div className="pb-actions"><Link href="/register" className="pb-button-primary">Create free account <ArrowRight aria-hidden="true" /></Link><Link href="/pricing" className="pb-button-ghost">View plans</Link></div>
    </section>
  )
}