import { requireAdmin } from '@/server/admin/context'
import { adminRest } from '@/server/admin/rest'

export default async function AdminTopicsPage() {
  await requireAdmin('academics.questions')
  const items = await adminRest<{ topic: string; subject: string }[]>(
    'pb_items?select=topic,subject&limit=500',
  )
  return (
    <>
      <h1 className="pb-page-title">Topics</h1>
      <section className="pb-panel">
        <table className="pb-admin-table">
          <thead>
            <tr>
              <th>Subject</th>
              <th>Topic</th>
            </tr>
          </thead>
          <tbody>
            {items.map((t, i) => (
              <tr key={`${t.subject}-${t.topic}-${i}`}>
                <td>{t.subject}</td>
                <td>{t.topic}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  )
}