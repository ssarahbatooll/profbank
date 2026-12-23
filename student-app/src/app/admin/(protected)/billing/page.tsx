import Link from 'next/link'
import { requireAdmin } from '@/server/admin/context'
import { adminRest } from '@/server/admin/rest'

export default async function AdminBillingOverviewPage() {
  await requireAdmin('business.payments')

  let revenuePkr = 0
  let revenueMonth = 0
  let activePaid = 0
  let standard = 0
  let medai = 0
  let pending = 0
  let providers: { code: string; display_name: string; integration_status: string }[] = []

  const monthStart = new Date()
  monthStart.setUTCDate(1)
  monthStart.setUTCHours(0, 0, 0, 0)

  try {
    const payments = await adminRest<{ amount: number; created: string }[]>(
      'pb_payments?select=amount,created&order=created.desc&limit=5000',
    )
    for (const p of payments) {
      revenuePkr += p.amount
      if (p.created && Date.parse(p.created) >= monthStart.getTime()) revenueMonth += p.amount
    }
    const users = await adminRest<{ plan: string; expires: string | null }[]>(
      'pb_users?plan=in.(standard,medai)&select=plan,expires',
    )
    const now = Date.now()
    for (const u of users) {
      if (u.expires && Date.parse(u.expires) > now) {
        activePaid++
        if (u.plan === 'medai') medai++
        else standard++
      }
    }
    const orders = await adminRest<{ verification_status: string }[]>(
      'pb_payment_orders?verification_status=eq.pending&select=verification_status',
    )
    pending = orders.length
    providers = await adminRest(
      'pb_payment_providers?select=code,display_name,integration_status&order=code.asc',
    )
  } catch {
    /* migration pending */
  }

  return (
    <>
      <h1 className="pb-page-title">Billing overview</h1>
      <p className="pb-helper">Collected revenue from verified receipts only. No projected MRR inflation.</p>

      <div className="pb-two-col" style={{ marginTop: 16 }}>
        <section className="pb-panel">
          <p className="pb-eyebrow">All time</p>
          <p className="pb-page-title" style={{ fontSize: '1.5rem' }}>
            Rs. {revenuePkr.toLocaleString()}
          </p>
          <p className="pb-helper">Verified payments</p>
        </section>
        <section className="pb-panel">
          <p className="pb-eyebrow">This month</p>
          <p className="pb-page-title" style={{ fontSize: '1.5rem' }}>
            Rs. {revenueMonth.toLocaleString()}
          </p>
        </section>
        <section className="pb-panel">
          <p className="pb-eyebrow">Active paid</p>
          <p className="pb-page-title" style={{ fontSize: '1.5rem' }}>
            {activePaid}
          </p>
          <p className="pb-helper">
            Standard {standard} · MedAI {medai}
          </p>
        </section>
        <section className="pb-panel">
          <p className="pb-eyebrow">Pending verification</p>
          <p className="pb-page-title" style={{ fontSize: '1.5rem' }}>
            {pending}
          </p>
          <Link href="/admin/payments" className="pb-link">
            Open payment queue
          </Link>
        </section>
      </div>

      <section className="pb-panel" style={{ marginTop: 16 }}>
        <h2 className="pb-auth-title">Payment providers</h2>
        {!providers.length && <p className="pb-helper">Not connected — apply migration 010 and configure providers.</p>}
        <ul className="pb-helper">
          {providers.map((p) => (
            <li key={p.code}>
              {p.display_name}:{' '}
              {p.integration_status === 'not_connected' ? 'Not connected' : p.integration_status}
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}