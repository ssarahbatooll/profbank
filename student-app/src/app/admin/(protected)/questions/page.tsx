import Link from 'next/link'
import { requireAdmin } from '@/server/admin/context'
import { adminRest } from '@/server/admin/rest'

export default async function AdminQuestionsPage() {
  await requireAdmin('academics.questions')
  const items = await adminRest<
    { id: string; subject: string; topic: string; active: boolean; demo: boolean }[]
  >('pb_items?select=id,subject,topic,active,demo&order=subject&limit=200')

  return (
    <>
      <h1 className="pb-page-title">Question bank</h1>
      <p className="pb-helper">
        Master CSV remains in <code>editorial/private/medbank_questions.csv</code> (unchanged).
        Published items below come from <code>pb_items</code>.
      </p>
      <section className="pb-panel">
        <table className="pb-admin-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Subject</th>
              <th>Topic</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {items.map((q) => (
              <tr key={q.id}>
                <td>
                  <Link href={`/admin/questions/${q.id}`} className="pb-link">
                    {q.id}
                  </Link>
                </td>
                <td>{q.subject}</td>
                <td>{q.topic}</td>
                <td>{q.active ? 'Published' : 'Inactive'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!items.length && <p className="pb-helper">No items in pb_items yet.</p>}
      </section>
    </>
  )
}