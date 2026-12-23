import Link from 'next/link'
import type { Permission } from '@/server/admin/permissions'

type NavItem = { href: string; label: string; permission?: Permission }

const SECTIONS: { title: string; items: NavItem[] }[] = [
  {
    title: 'Overview',
    items: [
      { href: '/admin/dashboard', label: 'Dashboard', permission: 'overview.dashboard' },
      { href: '/admin/analytics', label: 'Analytics', permission: 'overview.analytics' },
    ],
  },
  {
    title: 'Students',
    items: [
      { href: '/admin/students', label: 'All Students', permission: 'students.read' },
    ],
  },
  {
    title: 'Academics',
    items: [
      { href: '/admin/questions', label: 'Question Bank', permission: 'academics.questions' },
      { href: '/admin/questions/source', label: 'Source archive', permission: 'academics.questions' },
      { href: '/admin/questions/review', label: 'Question Review', permission: 'academics.questions' },
      { href: '/admin/reports', label: 'Reported Questions', permission: 'academics.questions' },
      { href: '/admin/questions/import', label: 'Import Questions', permission: 'academics.import' },
      { href: '/admin/demo', label: 'Demo experience', permission: 'academics.questions' },
      { href: '/admin/subjects', label: 'Subjects', permission: 'academics.questions' },
      { href: '/admin/topics', label: 'Topics', permission: 'academics.questions' },
    ],
  },
  {
    title: 'Business',
    items: [
      { href: '/admin/subscriptions', label: 'Subscriptions', permission: 'business.subscriptions' },
      { href: '/admin/payments', label: 'Payments', permission: 'business.payments' },
      { href: '/admin/pricing', label: 'Pricing', permission: 'business.pricing' },
    ],
  },
  {
    title: 'MedAI',
    items: [{ href: '/admin/medai', label: 'AI Overview', permission: 'medai.manage' }],
  },
  {
    title: 'Community',
    items: [
      { href: '/admin/community', label: 'Discussions', permission: 'community.moderate' },
      { href: '/admin/announcements', label: 'Announcements', permission: 'community.announcements' },
      { href: '/admin/support', label: 'Support', permission: 'community.support' },
    ],
  },
  {
    title: 'System',
    items: [
      { href: '/admin/team', label: 'Administrators', permission: 'system.team' },
      { href: '/admin/audit-logs', label: 'Audit Logs', permission: 'system.audit' },
      { href: '/admin/system-health', label: 'System Health', permission: 'system.health' },
      { href: '/admin/settings', label: 'Settings', permission: 'system.settings' },
    ],
  },
]

export function AdminSidebar({ permissions }: { permissions: Permission[] }) {
  const allowed = new Set(permissions)
  return (
    <nav className="pb-admin-nav" aria-label="Admin navigation">
      {SECTIONS.map((section) => {
        const items = section.items.filter((i) => !i.permission || allowed.has(i.permission))
        if (!items.length) return null
        return (
          <div key={section.title} className="pb-admin-nav__section">
            <p className="pb-admin-nav__title">{section.title}</p>
            {items.map((item) => (
              <Link key={item.href} href={item.href} className="pb-admin-nav__link">
                {item.label}
              </Link>
            ))}
          </div>
        )
      })}
    </nav>
  )
}