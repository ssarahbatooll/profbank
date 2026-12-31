import Link from 'next/link'
import { QuestionEditorForm } from '@/components/admin/QuestionEditorForm'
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
      demo: boolean
    }[]
  >(`pb_items?id=eq.${encodeURIComponent(id)}&select=*&limit=1`)
  const q = rows[0]
  if (!q) notFound()

  let revisions: { created_at: string; editor_id: string | null }[] = []
  try {
    revisions = await adminRest(
      `pb_item_revisions?item_id=eq.${encodeURIComponent(id)}&select=created_at,editor_id&order=created_at.desc&limit=5`,
    )
  } catch {
    /* migration 009 may be pending */
  }

  return (
    <>
      <p className="pb-helper">
        <Link href="/admin/questions" className="pb-link">Question bank</Link>
      </p>
      <h1 className="pb-page-title">Edit question</h1>
      <p className="pb-helper">
        Edit the stem, choices, answer, and explanation. You can add pictures to the question and the explanation.
        Master CSV in <code>editorial/private/</code> is never edited. Changes apply to published questions only, with revision history.
      </p>
      <QuestionEditorForm item={q} />
      {revisions.length > 0 && (
        <section className="pb-panel" style={{ marginTop: 16 }}>
          <h2 className="pb-auth-title">Recent revisions</h2>
          <ul className="pb-helper">
            {revisions.map((r) => (
              <li key={r.created_at}>
                {new Date(r.created_at).toLocaleString()} · editor {r.editor_id ?? '—'}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}