'use client'

import { useCallback, useState } from 'react'
import type { Progress } from '@/lib/engine'

export type StudyPayload = {
  username: string
  role: string
  exam?: string
  plan: string
  rev: number
  progress: Progress
  bank: Array<{
    id: string
    subject: string
    topic: string
    stem: string
    choices: string[]
    answer?: number
    why?: string
    ref?: string
  }>
  catalog: Array<{ id: string; subject: string; topic: string }>
}

export function useStudyApi(
  token: string,
  guest: boolean,
  p: Progress | null,
  rev: number | undefined,
) {
  const [busy, setBusy] = useState(false)

  const request = useCallback(
    async (op: string, body: Record<string, unknown> = {}) => {
      const r = await fetch('/api/study', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: 'Bearer ' + token } : {}),
        },
        body: JSON.stringify({
          ...body,
          op,
          guest: guest && !['login', 'register'].includes(op),
          progress: guest ? p : undefined,
          rev,
          mutationId:
            op === 'answer' && typeof crypto !== 'undefined' && crypto.randomUUID
              ? crypto.randomUUID()
              : undefined,
        }),
      })
      const d = await r.json()
      if (d.error) throw new Error(d.error)
      return d as StudyPayload
    },
    [token, guest, p, rev],
  )

  const withBusy = useCallback(
    async <T>(fn: () => Promise<T>) => {
      setBusy(true)
      try {
        return await fn()
      } finally {
        setBusy(false)
      }
    },
    [],
  )

  return { request, busy, withBusy }
}