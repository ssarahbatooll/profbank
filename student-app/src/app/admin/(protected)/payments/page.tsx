import Link from 'next/link'
import { PaymentVerifyForm } from '@/components/admin/PaymentVerifyForm'
import { requireAdmin } from '@/server/admin/context'
import { adminRest } from '@/server/admin/rest'

type Order = {
  id: string
  student_id: string | null
  plan: string
  expected_amount_pkr: number
  paid_amount_pkr: number | null
  merchant_txn_id: string | null
  verification_status: string
  provider_status: string
  created_at: string
}

type Payment = {
  receipt: string
  amount: number
  plan: string
  created: string
  student: string | null
}

export default async function AdminPaymentsPage() {
  const ctx = await requireAdmin('business.payments')
  const canVerify = ctx.user.role === 'superadmin' || ctx.user.role === 'admin'
  let payments: Payment[] = []
  let orders: Order[] = []
  try {
    payments = await adminRest('pb_payments?select=receipt,amount,plan,created,student&order=created.desc&limit=100')
    orders = await adminRest(
      'pb_payment_orders?select=id,student_id,plan,expected_amount_pkr,paid_amount_pkr,merchant_txn_id,verification_status,provider_status,created_at&order=created_at.desc&limit=100',
    )
  } catch {
    /* migration pending */
  }

  const pending = orders.filter((o) => o.verification_status === 'pending')
  const usernames = new Map<string, string>()
  const ids = [...new Set(orders.map((o) => o.student_id).filter(Boolean))] as string[]
  if (ids.length) {
    const rows = await adminRest<{ id: string; username: string }[]>(
      `pb_users?id=in.(${ids.map(encodeURIComponent).join(',')})&select=id,username`,
    )
    for (const r of rows) usernames.set(r.id, r.username)
  }

  return (
    <>
      <h1 className="pb-page-title">Payments</h1>
      <p className="pb-helper">
        Manual payment verification. Administrators with payment permissions verify settled funds before access
        activates. Screenshots alone never activate accounts.
      </p>

      <section className="pb-panel">
        <h2 className="pb-auth-title">Pending verification ({pending.length})</h2>
        {!pending.length && <p className="pb-helper">No pending orders.</p>}
        {pending.map((o) => (
          <article key={o.id} style={{ borderBottom: '1px solid var(--pb-border)', padding: '12px 0' }}>
            <p className="pb-eyebrow">
              {o.id.slice(0, 8)}… · {o.plan} · Rs. {o.expected_amount_pkr} ·{' '}
              {o.student_id ? (
                <Link href={`/admin/students/${o.student_id}`} className="pb-link">
                  {usernames.get(o.student_id) ?? o.student_id.slice(0, 8)}
                </Link>
              ) : (
                '—'
              )}
            </p>
            {canVerify ? (
              <PaymentVerifyForm orderId={o.id} plan={o.plan} expectedPkr={o.expected_amount_pkr} />
            ) : (
              <p className="pb-helper">Awaiting administrator verification.</p>
            )}
          </article>
        ))}
      </section>

      <section className="pb-panel" style={{ marginTop: 16 }}>
        <h2 className="pb-auth-title">Verified receipts</h2>
        {!payments.length && <p className="pb-helper">No records yet.</p>}
        {payments.length > 0 && (
          <table className="pb-admin-table">
            <thead>
              <tr>
                <th>Receipt</th>
                <th>Amount (PKR)</th>
                <th>Plan</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((r) => (
                <tr key={r.receipt}>
                  <td>{r.receipt}</td>
                  <td>{r.amount}</td>
                  <td>{r.plan}</td>
                  <td>{r.created ? new Date(r.created).toLocaleDateString() : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="pb-panel" style={{ marginTop: 16 }}>
        <h2 className="pb-auth-title">All orders</h2>
        <table className="pb-admin-table">
          <thead>
            <tr>
              <th>Plan</th>
              <th>Expected</th>
              <th>Status</th>
              <th>Provider</th>
              <th>Created</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td>{o.plan}</td>
                <td>{o.expected_amount_pkr}</td>
                <td>{o.verification_status}</td>
                <td>{o.provider_status}</td>
                <td>{new Date(o.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  )
}