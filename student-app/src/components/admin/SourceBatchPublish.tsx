'use client'

import { useState } from 'react'

export function SourceBatchPublish({ sourceIds }: { sourceIds: string[] }) {
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  async function run() {
    setBusy(true)
    setErr('')
    setMsg('')
    try {
      const r = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          op: 'publish_source_batch',
          sourceIds,
          activate: true,
          demo: false,
          reason: 'Batch publish from source archive',
        }),
      })
      const d = await r.json()
      if (d.error) setErr(d.error)
      else {
        const ok = (d.results as { ok: boolean }[]).filter((x) => x.ok).length
        setMsg(`Published ${ok} of ${sourceIds.length}. Reloading…`)
        window.location.reload()
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="pb-panel" style={{ marginTop: 12 }}>
      <p className="pb-helper">
        Batch publish up to <strong>{sourceIds.length}</strong> unpublished rows on this page (active, not demo).
      </p>
      <button type="button" className="pb-button-primary" disabled={busy} onClick={run}>
        {busy ? 'Publishing…' : 'Publish batch'}
      </button>
      {err && <p className="pb-alert">{err}</p>}
      {msg && <p className="pb-helper">{msg}</p>}
    </div>
  )
}