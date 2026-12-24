'use client'

import { useState } from 'react'

async function postMutation(path: string, body: Record<string, unknown> = {}) {
  const r = await fetch(path, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  })
  const d = (await r.json().catch(() => ({}))) as { error?: string; redirectTo?: string; ok?: boolean }
  if (!r.ok || d.error) throw new Error(d.error || 'Request failed')
  if (d.redirectTo) window.location.assign(d.redirectTo)
  return d
}

export function AdminSignOutButton({ className }: { className?: string }) {
  const [busy, setBusy] = useState(false)
  return (
    <button
      type="button"
      className={className ?? 'pb-header-link'}
      disabled={busy}
      onClick={async () => {
        setBusy(true)
        try {
          await postMutation('/api/auth/sign-out', { next: '/' })
          window.location.assign('/')
        } catch {
          setBusy(false)
        }
      }}
    >
      {busy ? 'Signing out…' : 'Sign out'}
    </button>
  )
}

export function AdminOpenStudyButton({ className }: { className?: string }) {
  const [busy, setBusy] = useState(false)
  return (
    <button
      type="button"
      className={className ?? 'pb-link'}
      disabled={busy}
      onClick={() => {
        setBusy(true)
        void postMutation('/api/admin/study-view', { action: 'enter' }).catch(() => setBusy(false))
      }}
    >
      {busy ? 'Opening…' : 'View Student App'}
    </button>
  )
}

export function ReturnToAdminButton({ className }: { className?: string }) {
  const [busy, setBusy] = useState(false)
  return (
    <button
      type="button"
      className={className ?? 'pb-link'}
      disabled={busy}
      onClick={() => {
        setBusy(true)
        void postMutation('/api/admin/study-view', { action: 'leave' }).catch(() => setBusy(false))
      }}
    >
      {busy ? 'Returning…' : 'Return to Admin'}
    </button>
  )
}