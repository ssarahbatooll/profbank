import Link from 'next/link'
import type { Progress } from '@/lib/engine'
import { ScoreRing } from '@/components/study/StudyDesign'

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

  const submitted = answers.filter((a) => a.pick >= 0)
  const correct = submitted.filter((a) => a.ok).length
  const incorrect = submitted.length - correct
  const acc = submitted.length ? Math.round((correct / submitted.length) * 100) : null
  const cards = progress.cards.length

  return (
    <section className="pb-panel pb-flow">
      <div className="pb-ring-card"><ScoreRing label="Demo accuracy" value={acc} /><div>
        <p className="pb-eyebrow">Demo complete</p>
        <h2>Your LockinDoc practice report</h2>
      </div></div>
      <p className="pb-helper">
        You reached all {questionLimit} questions in the free demo. Across your submitted answers, {correct} were correct and {incorrect} are worth revisiting.
      </p>
      <ul className="pb-helper">
        <li>Dr Cat requests used · {medaiUsed} / {medaiLimit}</li>
        <li>Flashcards created · {cards}</li>
      </ul>
      <p className="pb-helper">
        Your preparation has started. Unlock the complete published question bank and continue
        practicing across all seven subjects.
      </p>
      <Link href="/pricing" className="pb-button-primary">View plans</Link>
    </section>
  )
}