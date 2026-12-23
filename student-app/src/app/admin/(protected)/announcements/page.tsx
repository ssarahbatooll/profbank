import { requireAdmin } from '@/server/admin/context'
import { adminRest } from '@/server/admin/rest'

export default async function AdminAnnouncementsPage() {
  await requireAdmin('community.announcements')
  let rows: Record<string, unknown>[] = []
  try {
    rows = await adminRest('pb_announcements?select=*&order=created_at.desc&limit=50')
  } catch {
    /* migration */
  }
  return (
    <>
      <h1 className="pb-page-title">Announcements</h1>
      <section className="pb-panel">
        {!rows.length && <p className="pb-helper">No announcements yet. Create via API/SQL until composer UI ships.</p>}
        {rows.map((a) => (
          <article key={String(a.id)} style={{ marginBottom: 16 }}>
            <h2 className="pb-auth-title">{String(a.title)}</h2>
            <p className="pb-helper">{String(a.status)} · {String(a.audience)}</p>
            <p>{String(a.body)}</p>
          </article>
        ))}
      </section>
    </>
  )
}