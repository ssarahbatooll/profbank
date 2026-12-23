import { requireAdmin } from '@/server/admin/context'
import { listAudit } from '@/server/admin/queries'

export default async function AdminAuditPage() {
  await requireAdmin('system.audit')
  let entries: Record<string, unknown>[] = []
  try {
    entries = await listAudit(100)
  } catch {
    /* migration */
  }
  return (
    <>
      <h1 className="pb-page-title">Audit log</h1>
      <section className="pb-panel">
        {!entries.length && <p className="pb-helper">No administrative actions logged yet.</p>}
        <table className="pb-admin-table">
          <thead>
            <tr>
              <th>When</th>
              <th>Action</th>
              <th>Target</th>
              <th>Actor</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((e) => (
              <tr key={String(e.id)}>
                <td>{new Date(String(e.created_at)).toLocaleString()}</td>
                <td>{String(e.action)}</td>
                <td>
                  {String(e.target_type)} {String(e.target_id ?? '')}
                </td>
                <td>{String(e.actor_role)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  )
}