import { requireAdmin } from '@/server/admin/context'
import { adminRest } from '@/server/admin/rest'

export default async function AdminSupportPage() {
  await requireAdmin('community.support')
  let rows: Record<string, unknown>[] = []
  try {
    rows = await adminRest('pb_support_tickets?select=*&order=created_at.desc&limit=50')
  } catch {
    /* migration */
  }
  return (
    <>
      <h1 className="pb-page-title">Support requests</h1>
      <section className="pb-panel">
        {!rows.length && <p className="pb-helper">No tickets submitted yet.</p>}
        {rows.map((t) => (
          <article key={String(t.id)} style={{ marginBottom: 16 }}>
            <h2 className="pb-auth-title">{String(t.subject)}</h2>
            <p className="pb-helper">{String(t.status)}</p>
            <p>{String(t.body)}</p>
          </article>
        ))}
      </section>
    </>
  )
}