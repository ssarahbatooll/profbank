import Link from 'next/link'
import { ReportQueueActions } from '@/components/admin/ReportQueueActions'
import { requireAdmin } from '@/server/admin/context'
import { adminRest } from '@/server/admin/rest'

export default async function AdminReportsPage() {
  await requireAdmin('academics.questions')
  let rows: {
    id: string
    question_id: string
    category: string
    status: string
    comment: string | null
    created_at: string
  }[] = []
  try {
    rows = await adminRest(
      'pb_question_reports?select=id,question_id,category,status,comment,created_at&order=created_at.desc&limit=100',
    )
  } catch {
    /* migration */
  }
  return (
    <>
      <h1 className="pb-page-title">Reported questions</h1>
      <p className="pb-helper">Student reports from the study UI. Resolve after editing in the question bank.</p>
      <section className="pb-panel">
        {!rows.length && <p className="pb-helper">No student reports in the queue.</p>}
        {rows.length > 0 && (
          <table className="pb-admin-table">
            <thead>
              <tr>
                <th>Question</th>
                <th>Category</th>
                <th>Comment</th>
                <th>Submitted</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>
                    <Link href={`/admin/questions/${encodeURIComponent(r.question_id)}`} className="pb-link">
                      {r.question_id}
                    </Link>
                  </td>
                  <td>{r.category}</td>
                  <td className="pb-helper" style={{ maxWidth: 240 }}>
                    {(r.comment ?? '').slice(0, 120)}
                  </td>
                  <td>{new Date(r.created_at).toLocaleDateString()}</td>
                  <td>
                    <ReportQueueActions reportId={r.id} status={r.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  )
}