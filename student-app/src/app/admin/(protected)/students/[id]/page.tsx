import { AdminStudentActions } from '@/components/admin/AdminStudentActions'
import { requireAdmin } from '@/server/admin/context'
import { getStudent } from '@/server/admin/queries'
import { adminRest } from '@/server/admin/rest'
import { notFound } from 'next/navigation'
import type { StudentRow } from '@/server/admin/queries'

type ProgressShape = { tests?: unknown[]; answers?: { ok: boolean }[] }

export default async function AdminStudentProfilePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireAdmin('students.read')
  const { id } = await params
  const student = await getStudent(id)
  if (!student || (student as { role: string }).role !== 'student') notFound()
  const s = student as StudentRow & { role: string; progress?: ProgressShape }

  let payments: { receipt: string; amount: number; plan: string; created: string }[] = []
  let usage = 0
  try {
    payments = await adminRest(
      `pb_payments?student=eq.${id}&select=receipt,amount,plan,created&order=created.desc`,
    )
    const usageRows = await adminRest<{ micro_usd: number }[]>(
      `pb_usage?student=eq.${id}&select=micro_usd`,
    )
    usage = usageRows.reduce((s, r) => s + r.micro_usd, 0)
  } catch {
    /* tables may be empty */
  }

  const progress = s.progress
  const tests = progress?.tests?.length ?? 0
  const answers = progress?.answers ?? []
  const acc =
    answers.length > 0
      ? Math.round((answers.filter((a) => a.ok).length / answers.length) * 100)
      : null

  return (
    <>
      <h1 className="pb-page-title">{s.full_name || s.username}</h1>
      <p className="pb-helper">@{s.username}</p>

      <section className="pb-panel">
        <h2 className="pb-auth-title">Overview</h2>
        <p>College · {s.college}</p>
        <p>Exam date · {s.exam}</p>
        <p>Plan · {s.plan}</p>
        <p>
          Subscription until ·{' '}
          {s.expires ? new Date(s.expires).toLocaleDateString() : 'Not active'}
        </p>
        <p>Accuracy (submitted) · {acc != null ? `${acc}%` : '—'}</p>
        <p>Tests in progress data · {tests}</p>
        <p>Dr Cat estimated usage (USD micro) · {usage}</p>
      </section>

      <section className="pb-panel">
        <h2 className="pb-auth-title">Payments</h2>
        {payments.length ? (
          <table className="pb-admin-table">
            <thead>
              <tr>
                <th>Receipt</th>
                <th>PKR</th>
                <th>Plan</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.receipt}>
                  <td>{p.receipt}</td>
                  <td>{p.amount}</td>
                  <td>{p.plan}</td>
                  <td>{new Date(p.created).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="pb-helper">No verified payments recorded.</p>
        )}
      </section>

      <AdminStudentActions studentId={id} blocked={s.blocked} />
    </>
  )
}