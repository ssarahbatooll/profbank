import Link from 'next/link'
import { requireAdmin } from '@/server/admin/context'
import { getDashboardStats } from '@/server/admin/queries'

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="pb-admin-stat">
      <strong>{value}</strong>
      <span className="pb-helper">{label}</span>
    </div>
  )
}

export default async function AdminDashboardPage() {
  const ctx = await requireAdmin('overview.dashboard')
  const stats = await getDashboardStats()
  const name = ctx.user.full_name?.split(' ')[0] || ctx.user.username
  const spentUsd = (stats.medai.spentUsdMicro / 1_000_000).toFixed(2)
  const budgetUsd = (stats.medai.budgetUsdMicro / 1_000_000).toFixed(2)

  return (
    <>
      <h1 className="pb-page-title">Welcome back, {name}</h1>
      {!stats.schemaReady && (
        <p className="pb-alert" role="alert">
          Run database migration <code>db/migrations/004_admin_portal.sql</code> on Supabase, then
          refresh this page.
        </p>
      )}

      <section className="pb-panel" style={{ marginTop: 20 }}>
        <h2 className="pb-auth-title">Needs attention</h2>
        <ul className="pb-helper">
          {stats.attention.pendingPayments > 0 && (
            <li>
              <Link href="/admin/payments" className="pb-link">
                {stats.attention.pendingPayments} payment(s) awaiting verification
              </Link>
            </li>
          )}
          {stats.attention.openReports > 0 && (
            <li>
              <Link href="/admin/reports" className="pb-link">
                {stats.attention.openReports} reported question(s)
              </Link>
            </li>
          )}
          {stats.attention.openSupport > 0 && (
            <li>
              <Link href="/admin/support" className="pb-link">
                {stats.attention.openSupport} open support request(s)
              </Link>
            </li>
          )}
          {stats.medai.paused && <li>MedAI is paused</li>}
          {stats.attention.pendingPayments === 0 &&
            stats.attention.openReports === 0 &&
            stats.attention.openSupport === 0 &&
            !stats.medai.paused && <li>Nothing urgent right now.</li>}
        </ul>
      </section>

      <h2 className="pb-auth-title" style={{ marginTop: 28 }}>
        Business overview
      </h2>
      <div className="pb-admin-stat-grid">
        <Stat label="Registered students" value={stats.students.registered} />
        <Stat label="Paying students" value={stats.students.paying} />
        <Stat label="Standard plan" value={stats.students.standard} />
        <Stat label="MedAI plan" value={stats.students.medai} />
        <Stat label="Demo users" value={stats.students.demo} />
        <Stat label="Revenue this month (PKR)" value={stats.revenue} />
      </div>

      <h2 className="pb-auth-title" style={{ marginTop: 28 }}>
        Question bank
      </h2>
      <div className="pb-admin-stat-grid">
        <Stat label="Published MCQs" value={stats.questionBank.published} />
        <Stat label="Unpublished / inactive" value={stats.questionBank.unpublished} />
        <Stat label="Open reports" value={stats.questionBank.reportedOpen} />
        <Stat label="Source archive (imported)" value={stats.questionBank.sourceArchive} />
      </div>

      <h2 className="pb-auth-title" style={{ marginTop: 28 }}>
        Engagement (relational)
      </h2>
      <div className="pb-admin-stat-grid">
        <Stat label="Answers logged today" value={stats.engagement.answersLoggedToday} />
        <Stat label="Tests completed today" value={stats.engagement.testsCompletedToday} />
      </div>

      <h2 className="pb-auth-title" style={{ marginTop: 28 }}>
        MedAI
      </h2>
      <div className="pb-admin-stat-grid">
        <Stat label="Requests today" value={stats.medai.requestsToday} />
        <Stat label="Total requests" value={stats.medai.requestsTotal} />
        <Stat label="Estimated spend (USD)" value={spentUsd} />
        <Stat label="Pilot budget (USD)" value={budgetUsd} />
      </div>
    </>
  )
}