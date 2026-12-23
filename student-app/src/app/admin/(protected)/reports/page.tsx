import { requireAdmin } from '@/server/admin/context'
import { adminRest } from '@/server/admin/rest'

export default async function AdminReportsPage() {
  await requireAdmin('academics.questions')
  let rows: Record<string, unknown>[] = []
  try {
    rows = await adminRest('pb_question_reports?select=*&order=created_at.desc&limit=100')
  } catch {
    /* migration */
  }
  return (
    <>
      <h1 className="pb-page-title">Reported questions</h1>
      <section className="pb-panel">
        <ReportTable rows={rows} />
      </section>
    </>
  )
}

function ReportTable({ rows }: { rows: Record<string, unknown>[] }) {
  if (!rows.length) return <p className="pb-helper">No student reports in the queue.</p>
  return (
    <table className="pb-admin-table">
      <thead>
        <tr>
          <th>Question</th>
          <th>Category</th>
          <th>Status</th>
          <th>Submitted</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={String(r.id)}>
            <td>{String(r.question_id)}</td>
            <td>{String(r.category)}</td>
            <td>{String(r.status)}</td>
            <td>{r.created_at ? new Date(String(r.created_at)).toLocaleDateString() : '—'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}