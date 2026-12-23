import Link from 'next/link'
import { requireAdmin } from '@/server/admin/context'
import { listStudents } from '@/server/admin/queries'

export default async function AdminStudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; college?: string; plan?: string }>
}) {
  await requireAdmin('students.read')
  const sp = await searchParams
  const students = await listStudents({
    q: sp.q,
    college: sp.college,
    plan: sp.plan,
  })

  return (
    <>
      <h1 className="pb-page-title">Students</h1>
      <form className="pb-panel" method="get">
        <label className="pb-label" htmlFor="q">
          Search
        </label>
        <input id="q" name="q" className="pb-input" defaultValue={sp.q ?? ''} placeholder="Username or name" />
        <label className="pb-label" htmlFor="college">
          College
        </label>
        <select id="college" name="college" className="pb-select" defaultValue={sp.college ?? ''}>
          <option value="">All</option>
          <option value="DIMC">DIMC</option>
          <option value="DMC">DMC</option>
        </select>
        <label className="pb-label" htmlFor="plan">
          Plan
        </label>
        <select id="plan" name="plan" className="pb-select" defaultValue={sp.plan ?? ''}>
          <option value="">All</option>
          <option value="demo">Demo</option>
          <option value="standard">Standard</option>
          <option value="medai">MedAI</option>
        </select>
        <button type="submit" className="pb-button-primary">
          Apply filters
        </button>
      </form>

      <section className="pb-panel">
        <table className="pb-admin-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Username</th>
              <th>College</th>
              <th>Plan</th>
              <th>Status</th>
              <th>Last active</th>
            </tr>
          </thead>
          <tbody>
            {students.map((s) => (
              <tr key={s.id}>
                <td>
                  <Link href={`/admin/students/${s.id}`} className="pb-link">
                    {s.full_name || '—'}
                  </Link>
                </td>
                <td>{s.username}</td>
                <td>{s.college}</td>
                <td>{s.plan}</td>
                <td>{s.blocked ? 'Suspended' : 'Active'}</td>
                <td>
                  {s.last_active_at
                    ? new Date(s.last_active_at).toLocaleDateString()
                    : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!students.length && <p className="pb-helper">No students match your filters.</p>}
      </section>
    </>
  )
}