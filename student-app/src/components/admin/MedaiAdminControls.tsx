'use client'

import { useState } from 'react'

export function MedaiAdminControls({ paused }: { paused: boolean }) {
  const [msg, setMsg] = useState('')

  async function toggle(pause: boolean) {
    const reason = window.prompt(pause ? 'Reason for pausing Dr Cat?' : 'Reason for resuming Dr Cat?')
    if (!reason) return
    const r = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ op: 'medai_pause', paused: pause, reason }),
    })
    const d = await r.json()
    if (d.error) {
      setMsg(d.error)
      return
    }
    window.location.reload()
  }

  return (
    <section className="pb-panel">
      <h2 className="pb-auth-title">Emergency controls</h2>
      <p className="pb-helper">Status · {paused ? 'Paused' : 'Active'}</p>
      {paused ? (
        <button type="button" className="pb-button-primary" onClick={() => toggle(false)}>
          Resume Dr Cat
        </button>
      ) : (
        <button type="button" className="pb-button-primary" onClick={() => toggle(true)}>
          Pause Dr Cat
        </button>
      )}
      {msg && <p className="pb-alert">{msg}</p>}
    </section>
  )
}