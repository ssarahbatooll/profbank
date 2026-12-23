'use client'

import { useEffect, useState } from 'react'

export function MedAIExampleShowcase({ questionId }: { questionId: string }) {
  const [examples, setExamples] = useState<{ title: string; body: string; category: string }[]>([])
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open || examples.length) return
    fetch('/api/study', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ op: 'medai_example', id: questionId, guest: true }),
    })
      .then((r) => r.json())
      .then((d) => setExamples(d.examples ?? []))
      .catch(() => setExamples([]))
  }, [open, questionId, examples.length])

  return (
    <section className="pb-panel" style={{ marginTop: 16 }}>
      <h2 className="pb-auth-title">See how MedAI helps</h2>
      <p className="pb-helper">
        Reviewed example explanations (no API cost). Register for five live, question-specific
        MedAI requests.
      </p>
      <button type="button" className="pb-button-ghost" onClick={() => setOpen(!open)}>
        {open ? 'Hide examples' : 'View example MedAI explanation'}
      </button>
      {open &&
        examples.map((ex) => (
          <article key={ex.title} style={{ marginTop: 12 }}>
            <p className="pb-eyebrow">{ex.category.replace(/_/g, ' ')}</p>
            <strong>{ex.title}</strong>
            <p className="pb-helper">{ex.body}</p>
          </article>
        ))}
      {open && !examples.length && <p className="pb-helper">Examples load after demo migrations run.</p>}
    </section>
  )
}