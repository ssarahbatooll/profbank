import Link from 'next/link'
import type { Progress } from '@/lib/engine'

export function DemoCompletionReport({
  progress,
  questionLimit,
  medaiUsed,
  medaiLimit,
}: {
  progress: Progress
  questionLimit: number
  medaiUsed: number
  medaiLimit: number
}) {
  const answers = progress.tests.flatMap((t) => t.answers)
  const unique = new Set(answers.map((a) => a.id))
  if (unique.size < questionLimit) return null

  const correct = answers.filter((a) => a.ok).length
  const incorrect = answers.filter((a) => !a.ok && a.pick >= 0).length
  const acc = answers.length ? Math.round((correct / answers.length) * 100) : 0
  const cards = progress.cards.length

  return (
    <section className="pb-panel" style={{ marginTop: 24 }}>
      <p className="pb-eyebrow">Practice report</p>
      <h2 className="pb-auth-title">Your Profbank practice report</h2>
      <p className="pb-helper">
        You completed all {questionLimit} practice questions in the free demo. You answered{' '}
        {correct} correctly across your attempts and have {incorrect} to revisit.
      </p>
      <ul className="pb-helper">
        <li>Accuracy on submitted answers · {acc}%</li>
        <li>MedAI requests used · {medaiUsed} / {medaiLimit}</li>
        <li>Flashcards created · {cards}</li>
      </ul>
      <p className="pb-helper" style={{ marginTop: 12 }}>
        Your preparation has started. Unlock the complete published question bank and continue
        practicing across all seven subjects.
      </p>
      <Link href="/pricing" className="pb-button-primary pb-button-block" style={{ display: 'flex' }}>
        View plans
      </Link>
      <p style={{ textAlign: 'center', marginTop: 12 }}>
        <Link href="/study" className="pb-link">
          Continue studying demo questions
        </Link>
      </p>
    </section>
  )
}