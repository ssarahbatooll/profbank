import Link from 'next/link'
import { requireAdmin } from '@/server/admin/context'
import { getDashboardStats } from '@/server/admin/queries'
import { Bell, BookOpen, ChartNoAxesCombined, Sparkles, UsersRound } from 'lucide-react'

function Stat({ label, value }: { label: string; value: string | number | null }) {
  return (
    <div className="pb-admin-stat">
      <strong>
        {value == null ? '—' : typeof value === 'number' ? value.toLocaleString('en-PK') : value}
      </strong>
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
      <header className="pb-page-intro">
        <p className="pb-eyebrow">Administration · Overview</p>
        <h1>Welcome back, {name}</h1>
        <p>Review what needs attention and how students are using LockinDoc.</p>
      </header>
      {!stats.schemaReady && (
        <p className="pb-alert" role="alert">
          Some dashboard records aren’t available right now. Refresh the page to try again.
        </p>
      )}

      <section className="pb-panel pb-flow">
        <div className="pb-section-title"><h2><Bell aria-hidden="true" /> Needs attention</h2></div>
        <ul className="pb-helper">
          {stats.attention.pendingPayments > 0 && (
            <li>
              <Link href="/admin/payments" className="pb-link">
                {stats.attention.pendingPayments} {stats.attention.pendingPayments === 1 ? 'payment' : 'payments'} awaiting verification
              </Link>
            </li>
          )}
          {stats.attention.openReports > 0 && (
            <li>
              <Link href="/admin/reports" className="pb-link">
                {stats.attention.openReports} {stats.attention.openReports === 1 ? 'reported question' : 'reported questions'}
              </Link>
            </li>
          )}
          {stats.attention.openSupport > 0 && (
            <li>
              <Link href="/admin/support" className="pb-link">
                {stats.attention.openSupport} open support {stats.attention.openSupport === 1 ? 'request' : 'requests'}
              </Link>
            </li>
          )}
          {stats.medai.paused && <li>Dr Cat is paused</li>}
          {stats.attention.pendingPayments === 0 &&
            stats.attention.openReports === 0 &&
            stats.attention.openSupport === 0 &&
            !stats.medai.paused && <li>Nothing urgent right now.</li>}
        </ul>
      </section>

      <div className="pb-section-title"><h2><UsersRound aria-hidden="true" /> Business overview</h2></div>
      <div className="pb-admin-stat-grid">
        <Stat label="Registered students" value={stats.students.registered} />
        <Stat label="Paying students" value={stats.students.paying} />
        <Stat label="Standard plan" value={stats.students.standard} />
        <Stat label="Dr Cat plan" value={stats.students.medai} />
        <Stat label="Demo users" value={stats.students.demo} />
        <Stat label="Expired paid access" value={stats.students.expiredPaid ?? null} />
        <Stat label="Revenue this month (PKR)" value={stats.revenue} />
      </div>

      <div className="pb-section-title"><h2><BookOpen aria-hidden="true" /> Question bank</h2></div>
      <div className="pb-admin-stat-grid">
        <Stat label="Published MCQs" value={stats.questionBank.published} />
        <Stat label="Unpublished / inactive" value={stats.questionBank.unpublished} />
        <Stat label="Open reports" value={stats.questionBank.reportedOpen} />
        <Stat label="Source archive (imported)" value={stats.questionBank.sourceArchive} />
      </div>

      <div className="pb-section-title"><h2><ChartNoAxesCombined aria-hidden="true" /> Study engagement</h2></div>
      <div className="pb-admin-stat-grid">
        <Stat label="Answers logged today" value={stats.engagement.answersLoggedToday} />
        <Stat label="Tests completed today" value={stats.engagement.testsCompletedToday} />
      </div>

      <div className="pb-section-title"><h2><Sparkles aria-hidden="true" /> Dr Cat</h2></div>
      <div className="pb-admin-stat-grid">
        <Stat label="Requests today" value={stats.medai.requestsToday} />
        <Stat label="Total requests" value={stats.medai.requestsTotal} />
        <Stat label="Estimated spend (USD)" value={spentUsd} />
        <Stat label="Pilot budget (USD)" value={budgetUsd} />
      </div>
    </>
  )
}