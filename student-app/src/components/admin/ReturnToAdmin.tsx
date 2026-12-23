import Link from 'next/link'

export function ReturnToAdmin() {
  return (
    <div className="pb-admin-return">
      <Link href="/api/admin/study-view?leave=1" className="pb-link">
        Return to Admin
      </Link>
    </div>
  )
}