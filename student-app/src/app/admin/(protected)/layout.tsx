import { AdminShell } from '@/components/admin/AdminShell'
import { requireAdmin } from '@/server/admin/context'

export default async function AdminProtectedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const ctx = await requireAdmin()
  return <AdminShell user={ctx.user}>{children}</AdminShell>
}