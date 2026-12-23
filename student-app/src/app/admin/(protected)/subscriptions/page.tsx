import Link from 'next/link'
import { requireAdmin } from '@/server/admin/context'
import { adminRest } from '@/server/admin/rest'

export default async function AdminSubscriptionsPage() {
  await requireAdmin('business.subscriptions')
  const now = new Date().toISOString()
  const students = await adminRest<
    { id: string; username: string; plan: string; expires: string | null }[]
  >(
    `pb_users?role=eq.student&select=id,username,plan,expires&order=expires.desc.nullslast&limit=100`,
  )

  return (
    <>
      <h1 className="pb-page-title">Subscriptions</h1>
      <section className="pb-panel">
        <table className="pb-admin-table">
          <thead>
            <tr>
              <th>Student</th>
              <th>Plan</th>
              <th>Expires</th>
            </tr>
          </thead>
          <tbody>
            {students.map((s) => {
              const active = s.expires && s.expires > now
              return (
                <tr key={s.id}>
                  <td>
                    <Link href={`/admin/students/${s.id}`} className="pb-link">
                      {s.username}
                    </Link>
                  </td>
                  <td>{s.plan}</td>
                  <td>
                    {s.expires ? new Date(s.expires).toLocaleDateString() : '—'}{' '}
                    {!active && s.plan !== 'demo' ? '(expired)' : ''}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </section>
    </>
  )
}