'use client'

import { useEffect, useState } from 'react'

type Device = {
  id: string
  created_at: string
  last_seen_at: string
  user_agent: string | null
  current: boolean
}

export function AccountDevicesPanel() {
  const [devices, setDevices] = useState<Device[]>([])
  const [err, setErr] = useState('')
  const [msg, setMsg] = useState('')

  async function load() {
    const r = await fetch('/api/auth/devices')
    const d = await r.json()
    if (d.error) setErr(d.error)
    else setDevices(d.devices ?? [])
  }

  useEffect(() => {
    void load()
  }, [])

  async function revoke(id: string) {
    setErr('')
    const r = await fetch('/api/auth/devices', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId: id }),
    })
    const d = await r.json()
    if (d.error) setErr(d.error)
    else {
      setMsg('Device signed out.')
      void load()
    }
  }

  async function revokeAll() {
    setErr('')
    const r = await fetch('/api/auth/sign-out-all', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
    const d = await r.json()
    if (d.error) setErr(d.error)
    else {
      sessionStorage.removeItem('pb')
      window.location.href = '/'
    }
  }

  return (
    <section className="pb-panel">
      <h2 className="pb-auth-title">Your devices</h2>
      <p className="pb-helper">
        Stay signed in on phone and laptop. Revoke any device you do not recognize.
      </p>
      <ul className="pb-helper">
        {devices.map((d) => (
          <li key={d.id} style={{ marginBottom: 12 }}>
            {d.current ? <strong>This device</strong> : 'Other device'} · Last active{' '}
            {new Date(d.last_seen_at).toLocaleString()}
            <br />
            <small>{d.user_agent ?? 'Unknown browser'}</small>
            {!d.current && (
              <>
                {' '}
                <button type="button" className="pb-button-ghost" onClick={() => revoke(d.id)}>
                  Sign out device
                </button>
              </>
            )}
          </li>
        ))}
      </ul>
      {!devices.length && !err && <p className="pb-helper">Loading devices…</p>}
      <button type="button" className="pb-button-ghost" onClick={revokeAll}>
        Sign out all devices
      </button>
      {err && <p className="pb-alert">{err}</p>}
      {msg && <p className="pb-helper">{msg}</p>}
    </section>
  )
}