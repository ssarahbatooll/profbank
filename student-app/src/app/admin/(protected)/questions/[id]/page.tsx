import { requireAdmin } from '@/server/admin/context'
import { adminRest } from '@/server/admin/rest'
import { notFound } from 'next/navigation'

export default async function AdminQuestionEditorPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireAdmin('academics.questions')
  const { id } = await params
  const rows = await adminRest<
    {
      id: string
      subject: string
      topic: string
      stem: string
      choices: string[]
      answer: number
      why: string
      ref: string
      active: boolean
    }[]
  >(`pb_items?id=eq.${encodeURIComponent(id)}&select=*&limit=1`)
  const q = rows[0]
  if (!q) notFound()

  return (
    <>
      <h1 className="pb-page-title">Question {q.id}</h1>
      <section className="pb-panel">
        <p className="pb-eyebrow">
          {q.subject} · {q.topic}
        </p>
        <p className="pb-quiz stem">{q.stem}</p>
        <ol>
          {q.choices.map((c, i) => (
            <li key={i}>
              {String.fromCharCode(65 + i)}. {c} {i === q.answer ? '(answer)' : ''}
            </li>
          ))}
        </ol>
        <div className="pb-explain">
          <strong>Explanation</strong>
          <p>{q.why}</p>
          <small>{q.ref}</small>
        </div>
        <p className="pb-helper">Status · {q.active ? 'Published' : 'Inactive'}</p>
        <p className="pb-helper">
          Full editorial workflow (draft, version history, AI suggestions) uses{' '}
          <code>pb_question_versions</code> after source import. In-app rich editor is the next
          phase — use <code>editorial/Review.html</code> for offline review until then.
        </p>
      </section>
    </>
  )
}