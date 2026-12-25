import { MedaiAdminControls } from '@/components/admin/MedaiAdminControls'
import { requireAdmin } from '@/server/admin/context'
import { getDashboardStats, getSetting } from '@/server/admin/queries'

export default async function AdminMedaiPage() {
  await requireAdmin('medai.manage')
  const stats = await getDashboardStats()
  const settings = await getSetting('medai')
  return (
    <>
      <h1 className="pb-page-title">Dr Cat</h1>
      <div className="pb-admin-stat-grid">
        <Stat label="Requests today" value={stats.medai.requestsToday} />
        <Stat
          label="Estimated spend (USD)"
          value={(stats.medai.spentUsdMicro / 1_000_000).toFixed(2)}
        />
        <Stat label="Pilot budget (USD)" value={(stats.medai.budgetUsdMicro / 1_000_000).toFixed(2)} />
        <Stat label="Per-user monthly cap" value={String(settings?.per_user_monthly_requests ?? 100)} />
      </div>
      <p className="pb-helper">
        OpenAI key status ·{' '}
        {process.env.OPENAI_API_KEY || process.env.OPENAI_KEY ? 'Configured (value hidden)' : 'Missing'}
      </p>
      <MedaiAdminControls paused={stats.medai.paused} />
    </>
  )
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="pb-admin-stat">
      <strong>{value}</strong>
      <span className="pb-helper">{label}</span>
    </div>
  )
}