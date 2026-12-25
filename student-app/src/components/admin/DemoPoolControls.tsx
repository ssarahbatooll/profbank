'use client'

import { useState } from 'react'

export function DemoPoolControls({ subjects }: { subjects: string[] }) {
  const [questionId, setQuestionId] = useState('')
  const [slot, setSlot] = useState(0)
  const [subject, setSubject] = useState(subjects[0] ?? 'Medicine I')
  const [guestVisible, setGuestVisible] = useState(false)
  const [medaiLimit, setMedaiLimit] = useState(5)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  async function assign() {
    setErr('')
    const r = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        op: 'demo_pool_assign',
        questionId: questionId.trim(),
        slot,
        guestVisible,
        subject,
      }),
    })
    const d = await r.json()
    if (d.error) setErr(d.error)
    else {
      setMsg('Assigned. Refresh to see pool.')
      window.location.reload()
    }
  }

  async function saveSettings() {
    setErr('')
    const r = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        op: 'demo_settings',
        value: { medaiLifetimeLimit: medaiLimit },
      }),
    })
    const d = await r.json()
    if (d.error) setErr(d.error)
    else setMsg('Demo settings saved.')
  }

  return (
    <div className="pb-panel" style={{ marginTop: 16 }}>
      <h2 className="pb-auth-title">Manage demo pool</h2>
      <p className="pb-helper">Question must exist in pb_items (publish from source first).</p>
      <label className="pb-label">Question ID</label>
      <input className="pb-input" value={questionId} onChange={(e) => setQuestionId(e.target.value)} />
      <label className="pb-label">Subject</label>
      <select className="pb-select" value={subject} onChange={(e) => setSubject(e.target.value)}>
        {subjects.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
      <label className="pb-label">Slot order</label>
      <input
        type="number"
        className="pb-input"
        value={slot}
        onChange={(e) => setSlot(Number(e.target.value))}
      />
      <label className="pb-label" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <input
          type="checkbox"
          checked={guestVisible}
          onChange={(e) => setGuestVisible(e.target.checked)}
        />
        Guest-visible (max 3 should be checked)
      </label>
      <button type="button" className="pb-button-primary" onClick={assign}>
        Add / update pool slot
      </button>
      <hr style={{ margin: '16px 0', border: 'none', borderTop: '1px solid var(--pb-border)' }} />
      <label className="pb-label">Lifetime Dr Cat credits (registered demo)</label>
      <input
        type="number"
        className="pb-input"
        min={0}
        max={20}
        value={medaiLimit}
        onChange={(e) => setMedaiLimit(Number(e.target.value))}
      />
      <button type="button" className="pb-button-ghost" style={{ marginTop: 8 }} onClick={saveSettings}>
        Save Dr Cat limit setting
      </button>
      {err && <p className="pb-alert">{err}</p>}
      {msg && <p className="pb-helper">{msg}</p>}
    </div>
  )
}