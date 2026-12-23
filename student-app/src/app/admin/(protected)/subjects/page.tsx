import { requireAdmin } from '@/server/admin/context'
import { adminRest } from '@/server/admin/rest'

export default async function AdminSubjectsPage() {
  await requireAdmin('academics.questions')
  const items = await adminRest<{ subject: string }[]>('pb_items?select=subject')
  const counts = new Map<string, number>()
  for (const i of items) counts.set(i.subject, (counts.get(i.subject) ?? 0) + 1)
  const subjects = [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]))
  return (
    <>
      <h1 className="pb-page-title">Subjects</h1>
      <section className="pb-panel">
        <table className="pb-admin-table">
          <thead>
            <tr>
              <th>Subject</th>
              <th>Questions in pb_items</th>
            </tr>
          </thead>
          <tbody>
            {subjects.map(([name, n]) => (
              <tr key={name}>
                <td>{name}</td>
                <td>{n}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  )
}