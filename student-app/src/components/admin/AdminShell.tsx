import { ProfbankLogo } from '@/components/brand/ProfbankLogo'
import Link from 'next/link'
import { AdminSidebar } from './AdminSidebar'
import type { AdminUser } from '@/server/admin/context'
import { permissionsForRole } from '@/server/admin/permissions'

export function AdminShell({
  user,
  children,
}: {
  user: AdminUser
  children: React.ReactNode
}) {
  const perms = permissionsForRole(user.role)
  const name = user.full_name || user.username

  return (
    <div className="pb-admin">
      <aside className="pb-admin-side">
        <div className="pb-admin-side__brand">
          <ProfbankLogo href="/admin/dashboard" />
          <p className="pb-eyebrow" style={{ marginTop: 8 }}>
            Administration
          </p>
        </div>
        <AdminSidebar permissions={perms} />
        <div className="pb-admin-side__foot">
          <Link href="/api/admin/study-view" className="pb-link">
            View Student App
          </Link>
          <Link href="/api/auth/sign-out?next=/" className="pb-header-link">
            Sign out
          </Link>
        </div>
      </aside>
      <div className="pb-admin-main">
        <header className="pb-admin-top">
          <p className="pb-helper">
            {new Date().toLocaleDateString(undefined, {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </p>
          <p className="pb-helper">
            {name} · {user.role}
          </p>
        </header>
        <main className="pb-admin-content">{children}</main>
      </div>
    </div>
  )
}