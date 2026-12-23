'use client'

import { useState } from 'react'

export function SourcePublishButton({
  sourceId,
  hasItem,
}: {
  sourceId: string
  hasItem: boolean
}) {
  const [reason, setReason] = useState('')
  const [activate, setActivate] = useState(false)
  const [demo, setDemo] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  async function publish() {
    setErr('')
    setMsg('')
    if (!reason.trim()) {
      setErr('Reason required')
      return
    }
    const r = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        op: 'publish_source',
        sourceId,
        activate,
        demo,
        reason: reason.trim(),
      }),
    })
    const d = await r.json()
    if (d.error) {
      setErr(d.error)
      return
    }
    setMsg(hasItem ? `Updated ${d.itemId}` : `Published ${d.itemId}`)
  }

  return (
    <div style={{ marginTop: 8 }}>
      <label className="pb-label" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
        <input type="checkbox" checked={activate} onChange={(e) => setActivate(e.target.checked)} />
        Activate for paid students
      </label>
      <label className="pb-label" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
        <input type="checkbox" checked={demo} onChange={(e) => setDemo(e.target.checked)} />
        Mark demo-eligible
      </label>
      <input
        className="pb-input"
        placeholder="Audit reason"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
      />
      <button type="button" className="pb-button-primary" style={{ marginTop: 6 }} onClick={publish}>
        {hasItem ? 'Update from source' : 'Publish to pb_items'}
      </button>
      {err && <p className="pb-alert">{err}</p>}
      {msg && <p className="pb-helper">{msg}</p>}
    </div>
  )
}