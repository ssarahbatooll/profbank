import { requireAdmin } from '@/server/admin/context'
import { adminRest } from '@/server/admin/rest'

export default async function AdminReviewPage() {
  await requireAdmin('academics.questions')
  let queue: Record<string, unknown>[] = []
  let versions: { publication_status: string }[] = []
  try {
    queue = await adminRest('pb_review_queue?select=*&limit=50')
    versions = await adminRest(
      'pb_question_versions?select=publication_status&limit=5000',
    )
  } catch {
    /* tables optional until import */
  }
  const byStatus = versions.reduce<Record<string, number>>((m, v) => {
    m[v.publication_status] = (m[v.publication_status] ?? 0) + 1
    return m
  }, {})

  return (
    <>
      <h1 className="pb-page-title">Question review</h1>
      <section className="pb-panel">
        <h2 className="pb-auth-title">Version pipeline</h2>
        {Object.keys(byStatus).length ? (
          <ul>
            {Object.entries(byStatus).map(([k, n]) => (
              <li key={k}>
                {k} · {n}
              </li>
            ))}
          </ul>
        ) : (
          <p className="pb-helper">
            No rows in <code>pb_question_versions</code> yet. After CSV import, structural (803),
            inspection (978), and clinical (3,629) queues populate from editorial flags.
          </p>
        )}
      </section>
      <section className="pb-panel">
        <h2 className="pb-auth-title">Review queue</h2>
        {!queue.length && <p className="pb-helper">Queue empty.</p>}
        {queue.map((q) => (
          <p key={String(q.source_id)}>
            {String(q.source_id)} · {String(q.category)} · {String(q.status)}
          </p>
        ))}
      </section>
    </>
  )
}