import { requireAdmin } from '@/server/admin/context'
import { adminRest } from '@/server/admin/rest'

export default async function AdminTeamPage() {
  await requireAdmin('system.team')
  const staff = await adminRest<
    { id: string; username: string; full_name: string | null; role: string; blocked: boolean }[]
  >('pb_users?role=in.(admin,superadmin)&select=id,username,full_name,role,blocked&order=role')
  return (
    <>
      <h1 className="pb-page-title">Administrators</h1>
      <p className="pb-helper">
        Invite Sarah via register, then promote her role here (superadmin only) or run SQL.
      </p>
      <section className="pb-panel">
        <table className="pb-admin-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Username</th>
              <th>Role</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {staff.map((u) => (
              <tr key={u.id}>
                <td>{u.full_name || '—'}</td>
                <td>{u.username}</td>
                <td>{u.role}</td>
                <td>{u.blocked ? 'Inactive' : 'Active'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  )
}