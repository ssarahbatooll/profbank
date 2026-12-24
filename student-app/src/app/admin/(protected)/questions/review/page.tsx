import Link from 'next/link'
import { requireAdmin } from '@/server/admin/context'
import { loadDryRun, loadStagingQueue, stagingCounts } from '@/server/admin/staging-queue'

export default async function AdminReviewPage() {
  await requireAdmin('academics.questions')
  const [counts, dryRun, queue] = await Promise.all([stagingCounts(), loadDryRun(), loadStagingQueue()])
  const p0 = queue.filter((row) => row.priority === 'P0_HOLD_CANDIDATE').slice(0, 12)
  const mismatches = queue.filter((row) => row.live_key !== row.source_key).slice(0, 12)

  return (
    <>
      <h1 className="pb-page-title">Question review</h1>
      <p className="pb-helper">
        Independent audit findings are staged for clinician review. Approving a question here does not
        publish it. AI drafts and populated fields are not medical approval.
      </p>
      <section className="pb-panel">
        <h2 className="pb-auth-title">Staging pipeline</h2>
        <ul>
          <li>Published in queue · {counts.total}</li>
          <li>P0 hold candidates · {counts.byPriority.P0_HOLD_CANDIDATE ?? 0}</li>
          <li>P1 priority review · {counts.byPriority.P1_PRIORITY_REVIEW ?? 0}</li>
          <li>P2 standard review · {counts.byPriority.P2_STANDARD_REVIEW ?? 0}</li>
          <li>Clinically approved · {counts.byState.clinically_approved ?? 0}</li>
          <li>Held in staging · {counts.byState.held ?? 0}</li>
        </ul>
        {dryRun && (
          <p className="pb-helper">
            Dry-run: live bank mutated = {String(dryRun.live_pb_items_mutated)} · source keys applied ={' '}
            {String(dryRun.source_keys_applied)} · proposals = {String(dryRun.proposals)}
          </p>
        )}
      </section>
      <section className="pb-panel">
        <h2 className="pb-auth-title">P0 first</h2>
        {p0.map((row) => (
          <p key={row.question_id}>
            <Link className="pb-link" href={`/admin/questions/review/${row.question_id}`}>
              {row.question_id}
            </Link>{' '}
            · {row.module} · {row.audit_flags || 'no flags'}
          </p>
        ))}
        <p>
          <Link className="pb-link" href="/admin/questions?priority=P0_HOLD_CANDIDATE">
            Open full P0 queue
          </Link>
        </p>
      </section>
      <section className="pb-panel">
        <h2 className="pb-auth-title">Source and live key discrepancies</h2>
        {mismatches.map((row) => (
          <p key={row.question_id}>
            <Link className="pb-link" href={`/admin/questions/review/${row.question_id}`}>
              {row.question_id}
            </Link>{' '}
            · live {row.live_key || '—'} · source {row.source_key || '—'}
          </p>
        ))}
      </section>
    </>
  )
}
