import Link from 'next/link'
import { requireAdmin } from '@/server/admin/context'
import { adminRest } from '@/server/admin/rest'
import { filterStagingQueue, loadStagingQueue, stagingCounts } from '@/server/admin/staging-queue'

const MODULES = ['Medicine I', 'Medicine II', 'Surgery I', 'Surgery II', 'Obstetrics', 'Gynaecology', 'Paediatrics']

export default async function AdminQuestionsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; module?: string; priority?: string; state?: string; page?: string }>
}) {
  await requireAdmin('academics.questions')
  const sp = await searchParams
  const page = Math.max(1, Number(sp.page ?? 1) || 1)
  const size = 40
  const [queue, counts, live] = await Promise.all([
    loadStagingQueue(),
    stagingCounts(),
    adminRest<{ id: string; active: boolean }[]>('pb_items?select=id,active&limit=1').catch(() => []),
  ])
  const filtered = filterStagingQueue(queue, {
    q: sp.q,
    module: sp.module,
    priority: sp.priority,
    state: sp.state,
  })
  const slice = filtered.slice((page - 1) * size, page * size)
  const pages = Math.max(1, Math.ceil(filtered.length / size))

  return (
    <>
      <h1 className="pb-page-title">Question bank manager</h1>
      <p className="pb-helper">
        Staging review only. Live published items stay unchanged until a clinician approves a version
        and the owner authorises production release. Source <code>needs_review</code> is not clinical approval.
      </p>
      <section className="pb-panel">
        <h2 className="pb-auth-title">Queue counts</h2>
        <p className="pb-helper">
          {counts.total} published items in staging · P0 {counts.byPriority.P0_HOLD_CANDIDATE ?? 0} · P1{' '}
          {counts.byPriority.P1_PRIORITY_REVIEW ?? 0} · P2 {counts.byPriority.P2_STANDARD_REVIEW ?? 0} ·
          clinically approved {counts.byState.clinically_approved ?? 0}
        </p>
        {!queue.length && (
          <p className="pb-helper">
            Run <code>python3 student-app/scripts/import-audit-staging.py</code> to load the audit queue.
          </p>
        )}
        {!live.length && <p className="pb-helper">Live bank lookup is unavailable in this environment.</p>}
      </section>
      <section className="pb-panel">
        <form className="pb-flow" method="get">
          <label>
            Search ID, topic or flag
            <input className="pb-input" name="q" defaultValue={sp.q ?? ''} />
          </label>
          <label>
            Module
            <select className="pb-select" name="module" defaultValue={sp.module ?? ''}>
              <option value="">All modules</option>
              {MODULES.map((module) => (
                <option key={module} value={module}>
                  {module}
                </option>
              ))}
            </select>
          </label>
          <label>
            Priority
            <select className="pb-select" name="priority" defaultValue={sp.priority ?? ''}>
              <option value="">All priorities</option>
              <option value="P0_HOLD_CANDIDATE">P0 hold candidate</option>
              <option value="P1_PRIORITY_REVIEW">P1 priority review</option>
              <option value="P2_STANDARD_REVIEW">P2 standard review</option>
            </select>
          </label>
          <label>
            Review state
            <select className="pb-select" name="state" defaultValue={sp.state ?? ''}>
              <option value="">All states</option>
              <option value="queued">Queued</option>
              <option value="held">Held</option>
              <option value="in_review">In review</option>
              <option value="revision_requested">Revision requested</option>
              <option value="clinically_approved">Clinically approved</option>
              <option value="quarantined">Quarantined in staging</option>
            </select>
          </label>
          <button className="pb-button-primary" type="submit">
            Filter
          </button>
        </form>
      </section>
      <section className="pb-panel">
        <table className="pb-admin-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Module</th>
              <th>Topic</th>
              <th>Priority</th>
              <th>State</th>
              <th>Live / source key</th>
            </tr>
          </thead>
          <tbody>
            {slice.map((row) => (
              <tr key={row.question_id}>
                <td>
                  <Link href={`/admin/questions/review/${row.question_id}`} className="pb-link">
                    {row.question_id}
                  </Link>
                </td>
                <td>{row.module}</td>
                <td>{row.topic}</td>
                <td>{row.priority.replaceAll('_', ' ')}</td>
                <td>{row.review_state.replaceAll('_', ' ')}</td>
                <td>
                  {row.live_key || '—'} / {row.source_key || '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!slice.length && <p className="pb-helper">No matching questions.</p>}
        <p className="pb-helper">
          Page {page} of {pages} · {filtered.length} matches
          {page > 1 && (
            <>
              {' '}
              · <Link href={`/admin/questions?page=${page - 1}`}>Previous</Link>
            </>
          )}
          {page < pages && (
            <>
              {' '}
              · <Link href={`/admin/questions?page=${page + 1}`}>Next</Link>
            </>
          )}
        </p>
      </section>
    </>
  )
}
