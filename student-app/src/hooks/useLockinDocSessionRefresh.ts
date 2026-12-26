'use client'

import { SESSION_REVOKED_MESSAGE } from '@/lib/session-codes'
import { useEffect, useRef } from 'react'

/** Keep Supabase access token fresh while pb_session remains valid. */
export function useLockinDocSessionRefresh(
  guest: boolean,
  onRevoked?: (message: string) => void,
) {
  const onRevokedRef = useRef(onRevoked)
  onRevokedRef.current = onRevoked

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
        if (d.code === 'SESSION_REVOKED') {
          onRevokedRef.current?.(d.error ?? SESSION_REVOKED_MESSAGE)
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
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refresh()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelled = true
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [guest])
}
