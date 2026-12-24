'use client'

import { useEffect, useState } from 'react'
import { Laptop, LogOut } from 'lucide-react'
import { STUDY_TIME_ZONE } from '@/lib/study-insights'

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
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  async function load() {
    setLoading(true)
    setErr('')
    try {
      const r = await fetch('/api/auth/devices')
      const d = await r.json()
      if (!r.ok || d.error) throw new Error(d.error || 'Could not load devices.')
      setDevices(d.devices ?? [])
    } catch (reason) { setErr(reason instanceof Error ? reason.message : 'Could not load devices.') }
    finally { setLoading(false) }
  }

  useEffect(() => {
    void load()
  }, [])

  async function revoke(id: string) {
    setErr('')
    setBusy(true)
    try {
      const r = await fetch('/api/auth/devices', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionId: id }) })
      const d = await r.json()
      if (!r.ok || d.error) throw new Error(d.error || 'Could not sign out this device.')
      setMsg('Device signed out.')
      await load()
    } catch (reason) { setErr(reason instanceof Error ? reason.message : 'Could not sign out this device.') }
    finally { setBusy(false) }
  }

  async function revokeAll() {
    if (!window.confirm('Sign out everywhere, including this device?')) return
    setErr('')
    setBusy(true)
    try {
      const r = await fetch('/api/auth/sign-out-all', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
      const d = await r.json()
      if (!r.ok || d.error) throw new Error(d.error || 'Could not sign out all devices.')
      sessionStorage.removeItem('pb')
      window.location.href = '/'
    } catch (reason) { setErr(reason instanceof Error ? reason.message : 'Could not sign out all devices.') }
    finally { setBusy(false) }
  }

  return (
    <section className="pb-panel pb-flow">
      <h2 className="pb-auth-title">Your devices</h2>
      <p className="pb-helper">
        Stay signed in on phone and laptop. Revoke any device you do not recognize.
      </p>
      <ul className="pb-helper">
        {devices.map((d) => (
          <li key={d.id} className="pb-tool-row">
            <div><Laptop size={18} aria-hidden="true" />
            {d.current ? <strong>This device</strong> : 'Other device'} · Last active{' '}
            {new Date(d.last_seen_at).toLocaleString('en-PK', { timeZone: STUDY_TIME_ZONE })}
            <br />
            <small>{d.user_agent ?? 'Unknown browser'}</small></div>
            {!d.current && (
              <>
                {' '}
                <button type="button" className="pb-button-ghost" disabled={busy} onClick={() => void revoke(d.id)}>
                  Sign out device
                </button>
              </>
            )}
          </li>
        ))}
      </ul>
      {loading && <div className="pb-skeleton" role="status" aria-label="Loading devices" />}
      <p className="pb-helper">
        Profbank keeps one active sign-in at a time. Signing in on another browser or phone ends this session.
      </p>
      {!loading && !devices.length && !err && <p className="pb-helper">No active session details to show.</p>}
      <button type="button" className="pb-button-ghost" disabled={busy || loading} onClick={() => void revokeAll()}>
        <LogOut aria-hidden="true" /> Sign out all devices
      </button>
      {err && <div className="pb-actions"><p className="pb-alert" role="alert">{err}</p><button className="pb-button-ghost" disabled={loading} onClick={() => void load()}>Reload devices</button></div>}
      {msg && <p className="pb-helper" role="status">{msg}</p>}
    </section>
  )
}