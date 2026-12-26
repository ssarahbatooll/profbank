import Link from 'next/link'
import { AdminCreateStudentForm } from '@/components/admin/AdminCreateStudentForm'
import { AdminStudentRowActions } from '@/components/admin/AdminStudentRowActions'
import { requireAdmin } from '@/server/admin/context'
import { listStudents } from '@/server/admin/queries'

export default async function AdminStudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; college?: string; plan?: string; page?: string }>
}) {
  await requireAdmin('students.read')
  const sp = await searchParams
  const parsedPage = Number(sp.page)
  const page = Number.isSafeInteger(parsedPage) && parsedPage >= 1 ? Math.min(parsedPage, 10000) : 1
  const college = ['DIMC', 'DMC'].includes(sp.college ?? '') ? sp.college : undefined
  const plan = ['demo', 'standard', 'medai'].includes(sp.plan ?? '') ? sp.plan : undefined
  const q = typeof sp.q === 'string' ? sp.q.trim().slice(0, 80) : ''
  const rows = await listStudents({ q, college, plan, offset: (page - 1) * 50, limit: 51 })
  const students = rows.slice(0, 50)
  const toPage = (n: number) => `/admin/students?${new URLSearchParams({ q, college: college ?? '', plan: plan ?? '', page: String(n) })}`

  return (
    <>
      <h1 className="pb-page-title">Students</h1>
      <p className="pb-helper">Create accounts, reset passwords, upgrade Standard accounts to Dr Cat, and check when students last signed in.</p>
      <AdminCreateStudentForm />
      <form className="pb-panel pb-flow" method="get">
        <div className="pb-form-grid">
        <div>
        <label className="pb-label" htmlFor="q">
          Search
        </label>
        <input id="q" name="q" className="pb-input" defaultValue={q} placeholder="Student ID, name, or email" />
        </div><div>
        <label className="pb-label" htmlFor="college">
          College
        </label>
        <select id="college" name="college" className="pb-select" defaultValue={college ?? ''}>
          <option value="">All</option>
          <option value="DIMC">DIMC</option>
          <option value="DMC">DMC</option>
        </select>
        </div><div>
        <label className="pb-label" htmlFor="plan">
          Plan
        </label>
        <select id="plan" name="plan" className="pb-select" defaultValue={plan ?? ''}>
          <option value="">All</option>
          <option value="demo">Demo</option>
          <option value="standard">Standard</option>
          <option value="medai">Dr Cat</option>
        </select>
        </div></div>
        <div className="pb-actions"><button type="submit" className="pb-button-primary">Apply filters</button>
          <Link className="pb-button-ghost" href="/admin/students">Clear</Link></div>
      </form>

      <section className="pb-panel pb-flow">
        <h2>Student directory</h2>
        <div className="pb-table-scroll" tabIndex={0} role="region" aria-label="Student directory table">
        <table className="pb-admin-table pb-student-table" role="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Username</th>
              <th>College</th>
              <th>Plan</th>
              <th>Status</th>
              <th>Last login</th>
              <th>Last activity</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {students.map((s) => (
              <tr key={s.id}>
                <td data-field="Name">{s.full_name || '—'}</td>
                <td data-field="Student ID">{s.username}</td>
                <td data-field="College">{s.college}</td>
                <td data-field="Plan">{s.plan}</td>
                <td data-field="Status"><span className="pb-badge">{s.blocked ? 'Suspended' : s.plan === 'demo' ? 'Demo' : Date.parse(s.expires ?? '') > Date.now() ? 'Active' : 'Expired'}</span></td>
                <td data-field="Last login">
                  {s.last_login_at
                    ? new Date(s.last_login_at).toLocaleString('en-PK', { timeZone: 'Asia/Karachi' })
                    : 'Never'}
                </td>
                <td data-field="Last activity">
                  {s.last_active_at
                    ? new Date(s.last_active_at).toLocaleString('en-PK', { timeZone: 'Asia/Karachi' })
                    : 'Never'}
                </td>
                <td data-field="Actions">
                  <AdminStudentRowActions studentId={s.id} plan={s.plan} name={s.full_name || s.username} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
        {!students.length && <p className="pb-helper">No students match your filters.</p>}
        <nav className="pb-actions" aria-label="Student directory pages">
          {page > 1 && <Link className="pb-button-ghost" href={toPage(page - 1)}>Previous</Link>}
          <span className="pb-helper">Page {page}</span>
          {rows.length > 50 && <Link className="pb-button-ghost" href={toPage(page + 1)}>Next</Link>}
        </nav>
      </section>
    </>
  )
}