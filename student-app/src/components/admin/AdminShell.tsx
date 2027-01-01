import { LockinDocLogo } from '@/components/brand/LockinDocLogo'
import { AdminOpenStudyButton, AdminSignOutButton } from './AdminSessionActions'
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
          <LockinDocLogo href="/admin/dashboard" />
          <p className="pb-eyebrow" style={{ marginTop: 8 }}>
            Administration
          </p>
        </div>
        <AdminSidebar permissions={perms} role={user.role} />
        <div className="pb-admin-side__foot">
          <AdminOpenStudyButton />
          <AdminSignOutButton />
        </div>
      </aside>
      <div className="pb-admin-main">
        <header className="pb-admin-top">
          <p className="pb-helper">
            {new Date().toLocaleDateString('en-PK', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
              timeZone: 'Asia/Karachi',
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