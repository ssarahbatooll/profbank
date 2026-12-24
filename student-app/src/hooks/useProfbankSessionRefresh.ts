'use client'

import { SESSION_REVOKED_MESSAGE } from '@/lib/session-codes'
import { useEffect } from 'react'

/** Keep Supabase access token fresh while pb_session remains valid. */
export function useProfbankSessionRefresh(
  guest: boolean,
  onRevoked?: (message: string) => void,
) {
  useEffect(() => {
    if (guest) return
    let cancelled = false

    let inflight: Promise<void> | null = null
    async function refresh() {
      if (inflight) return inflight
      inflight = (async () => {
      try {
        const r = await fetch('/api/auth/session', { credentials: 'include' })
        const d = (await r.json()) as {
          accessToken?: string
          code?: string
          error?: string
        }
        if (cancelled) return
        if (d.code === 'SESSION_REVOKED' || /another device/i.test(d.error ?? '')) {
          onRevoked?.(d.error ?? SESSION_REVOKED_MESSAGE)
          return
        }
        if (d.accessToken) sessionStorage.setItem('pb', d.accessToken)
      } catch {
        /* network blip — do not sign out */
      }
      })().finally(() => {
        inflight = null
      })
      return inflight
    }

    void refresh()
    const id = window.setInterval(() => void refresh(), 4 * 60 * 1000)
    return () => {
      cancelled = true
      window.clearInterval(id)
    }
  }, [guest, onRevoked])
}