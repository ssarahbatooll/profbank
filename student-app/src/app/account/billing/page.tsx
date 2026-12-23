import { redirect } from 'next/navigation'
import { StudentBillingPortal } from '@/components/billing/StudentBillingPortal'
import { readSessionCookie } from '@/server/session'

export default async function AccountBillingPage() {
  const session = await readSessionCookie()
  if (!session) redirect('/login?next=/account/billing')
  return (
    <main className="pb-study-shell">
      <StudentBillingPortal />
    </main>
  )
}