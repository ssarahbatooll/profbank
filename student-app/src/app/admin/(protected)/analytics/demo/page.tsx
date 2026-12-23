import { requireAdmin } from '@/server/admin/context'
import { adminRest } from '@/server/admin/rest'

export default async function DemoAnalyticsPage() {
  await requireAdmin('overview.analytics')
  let events: { event_type: string }[] = []
  try {
    events = await adminRest('pb_demo_events?select=event_type&limit=5000')
  } catch {
    /* migration */
  }
  const counts = events.reduce<Record<string, number>>((m, e) => {
    m[e.event_type] = (m[e.event_type] ?? 0) + 1
    return m
  }, {})

  return (
    <>
      <h1 className="pb-page-title">Demo conversion analytics</h1>
      <section className="pb-panel">
        {!Object.keys(counts).length && (
          <p className="pb-helper">Events appear as students use guest demo, register and study.</p>
        )}
        <table className="pb-admin-table">
          <thead>
            <tr>
              <th>Event</th>
              <th>Count</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(counts)
              .sort((a, b) => b[1] - a[1])
              .map(([k, n]) => (
                <tr key={k}>
                  <td>{k}</td>
                  <td>{n}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </section>
    </>
  )
}