import { DemoPoolControls } from '@/components/admin/DemoPoolControls'
import { requireAdmin } from '@/server/admin/context'
import { getDemoConfig, loadDemoPoolItems } from '@/server/demo/pool'
import { getSetting } from '@/server/admin/queries'

const SUBJECTS = [
  'Medicine I',
  'Medicine II',
  'Obstetrics',
  'Gynaecology',
  'Paediatrics',
  'Surgery I',
  'Surgery II',
]

export default async function AdminDemoPage() {
  await requireAdmin('academics.questions')
  const cfg = await getDemoConfig()
  const raw = await getSetting('demo')
  const pool = await loadDemoPoolItems()
  const guest = pool.filter((q) => ['demo-med1-01', 'demo-med1-02', 'demo-med1-03'].includes(q.id))

  return (
    <>
      <h1 className="pb-page-title">Demo experience</h1>
      <section className="pb-panel">
        <h2 className="pb-auth-title">Configuration</h2>
        <pre className="pb-helper" style={{ whiteSpace: 'pre-wrap' }}>
          {JSON.stringify(raw ?? cfg, null, 2)}
        </pre>
      </section>
      <DemoPoolControls subjects={SUBJECTS} />
      <section className="pb-panel">
        <h2 className="pb-auth-title">Assigned pool ({pool.length} questions)</h2>
        <table className="pb-admin-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Subject</th>
              <th>Topic</th>
            </tr>
          </thead>
          <tbody>
            {pool.map((q) => (
              <tr key={q.id}>
                <td>{q.id}</td>
                <td>{q.subject}</td>
                <td>{q.topic}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="pb-panel">
        <h2 className="pb-auth-title">Guest sample (3)</h2>
        <ul className="pb-helper">
          {guest.map((q) => (
            <li key={q.id}>
              {q.id} · {q.subject}
            </li>
          ))}
        </ul>
        <p>
          <a href="/demo" className="pb-link">
            Preview guest demo
          </a>
        </p>
      </section>
    </>
  )
}