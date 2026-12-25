'use client'

import { useEffect, useState } from 'react'
import { Sparkles } from 'lucide-react'

export function MedAIExampleShowcase({ questionId }: { questionId: string }) {
  const [examples, setExamples] = useState<{ title: string; body: string; category: string }[] | null>(null)
  const [open, setOpen] = useState(false)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (!open || examples !== null || error || !questionId) return
    fetch('/api/study', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ op: 'medai_example', id: questionId, guest: true }),
    })
      .then((r) => { if (!r.ok) throw new Error(); return r.json() })
      .then((d) => setExamples(d.examples ?? []))
      .catch(() => setError(true))
  }, [open, questionId, examples, error])

  return (
    <section className="pb-panel pb-flow">
      <div className="pb-section-title"><h2><Sparkles aria-hidden="true" /> See how Dr Cat helps</h2></div>
      <p className="pb-helper">
        Preview a reviewed example, then create a free account for five live, question-specific Dr Cat requests.
      </p>
      <button type="button" className="pb-button-ghost" aria-expanded={open} aria-controls="pb-example" onClick={() => setOpen(!open)}>
        {open ? 'Hide examples' : 'View example Dr Cat explanation'}
      </button>
      <div id="pb-example" hidden={!open}>
      {open &&
        examples?.map((ex) => (
          <article key={ex.title} style={{ marginTop: 12 }}>
            <p className="pb-eyebrow">{ex.category.replace(/_/g, ' ')}</p>
            <strong>{ex.title}</strong>
            <p className="pb-helper">{ex.body}</p>
          </article>
        ))}
      {open && !error && examples === null && !!questionId && <p className="pb-helper" role="status">Loading the example…</p>}
      {open && !error && (examples?.length === 0 || !questionId) && <p className="pb-helper">A reviewed example isn’t available for this preview yet.</p>}
      {open && error && <p className="pb-helper" role="alert">Couldn’t load the example. <button className="pb-button-ghost" onClick={() => setError(false)}>Retry</button></p>}
      </div>
    </section>
  )
}