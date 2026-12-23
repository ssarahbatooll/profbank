'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Activity, Archive, BookOpen, ChartNoAxesCombined, ClipboardCheck, CreditCard, FlaskConical, Flag, HeartPulse, LayoutDashboard, LifeBuoy, ListFilter, Megaphone, MessagesSquare, ReceiptText, Settings, ShieldCheck, Sparkles, Tags, Upload, UsersRound, Menu, X } from 'lucide-react'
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
      { href: '/admin/billing', label: 'Billing overview', permission: 'business.payments' },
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
  const path = usePathname()
  const [open, setOpen] = useState(false)
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])
  const icons = {
    dashboard: LayoutDashboard, analytics: ChartNoAxesCombined, students: UsersRound, questions: BookOpen,
    source: Archive, review: ClipboardCheck, reports: Flag, import: Upload, demo: FlaskConical, subjects: ListFilter, topics: Tags,
    subscriptions: CreditCard, payments: ReceiptText, pricing: Tags, medai: Sparkles, community: MessagesSquare,
    announcements: Megaphone, support: LifeBuoy, team: ShieldCheck, 'audit-logs': Activity, 'system-health': HeartPulse, settings: Settings,
  }
  const items = SECTIONS.flatMap((section) => section.items).filter((item) => !item.permission || allowed.has(item.permission))
  const current = [...items].sort((a, b) => b.href.length - a.href.length).find((item) => path === item.href || path.startsWith(`${item.href}/`))?.href
  return (
    <>
    <button type="button" className="pb-admin-mobile-label pb-button-ghost" disabled={!ready} aria-expanded={open} aria-controls="admin-navigation" onClick={() => setOpen(!open)}>
      {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />} Admin navigation
    </button>
    <nav className="pb-admin-nav" id="admin-navigation" data-open={open} aria-label="Admin navigation">
      {SECTIONS.map((section) => {
        const items = section.items.filter((i) => !i.permission || allowed.has(i.permission))
        if (!items.length) return null
        return (
          <div key={section.title} className="pb-admin-nav__section">
            <p className="pb-admin-nav__title">{section.title}</p>
            {items.map((item) => {
              const key = item.href.split('/').at(-1) as keyof typeof icons
              const Icon = icons[key] ?? BookOpen
              return <Link key={item.href} href={item.href} className="pb-admin-nav__link" onClick={() => setOpen(false)} aria-current={current === item.href ? 'page' : undefined}>
                <Icon aria-hidden="true" />{item.label}
              </Link>
            })}
          </div>
        )
      })}
    </nav>
    </>
  )
}