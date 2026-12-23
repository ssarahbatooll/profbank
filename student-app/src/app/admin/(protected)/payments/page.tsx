import { requireAdmin } from '@/server/admin/context'
import { adminRest } from '@/server/admin/rest'

export default async function AdminPaymentsPage() {
  await requireAdmin('business.payments')
  let payments: Record<string, unknown>[] = []
  let orders: Record<string, unknown>[] = []
  try {
    payments = await adminRest('pb_payments?select=*&order=created.desc&limit=100')
    orders = await adminRest('pb_payment_orders?select=*&order=created_at.desc&limit=100')
  } catch {
    /* migration pending */
  }

  return (
    <>
      <h1 className="pb-page-title">Payments</h1>
      <section className="pb-panel">
        <h2 className="pb-auth-title">Verified receipts</h2>
        <PaymentsTable rows={payments} cols={['receipt', 'amount', 'plan', 'created']} />
      </section>
      <section className="pb-panel">
        <h2 className="pb-auth-title">Payment orders</h2>
        <PaymentsTable
          rows={orders}
          cols={[
            'id',
            'plan',
            'expected_amount_pkr',
            'verification_status',
            'provider_status',
            'created_at',
          ]}
        />
      </section>
    </>
  )
}

function PaymentsTable({ rows, cols }: { rows: Record<string, unknown>[]; cols: string[] }) {
  if (!rows.length) return <p className="pb-helper">No records yet.</p>
  return (
    <table className="pb-admin-table">
      <thead>
        <tr>
          {cols.map((c) => (
            <th key={c}>{c}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={String(r.id ?? r.receipt ?? i)}>
            {cols.map((c) => (
              <td key={c}>{String(r[c] ?? '—')}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}