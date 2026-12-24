import { requireAdmin } from '@/server/admin/context'
import { getEnv, supabaseConfigured } from '@/server/env'

export default async function AdminHealthPage() {
  await requireAdmin('system.health')
  const env = getEnv()

  const checks = [
    {
      name: 'Database (Supabase REST)',
      status: supabaseConfigured() ? 'Healthy' : 'Configuration required',
    },
    {
      name: 'Session signing',
      status: env.SESSION_SECRET ? 'Healthy' : 'Configuration required',
    },
    {
      name: 'AbhiPay URLs',
      status:
        env.STANDARD_INTRO_URL && env.MEDAI_INTRO_URL ? 'Configured' : 'Configuration required',
    },
    {
      name: 'OpenAI',
      status: env.OPENAI_API_KEY || process.env.OPENAI_KEY ? 'Configured' : 'Missing',
    },
    {
      name: 'Environment',
      status: process.env.NODE_ENV ?? 'development',
    },
  ]

  return (
    <>
      <h1 className="pb-page-title">System health</h1>
      <section className="pb-panel">
        <table className="pb-admin-table">
          <thead>
            <tr>
              <th>Check</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {checks.map((c) => (
              <tr key={c.name}>
                <td>{c.name}</td>
                <td>{c.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="pb-helper">Secrets and API keys are never displayed on this page.</p>
      </section>
    </>
  )
}