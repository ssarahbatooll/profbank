'use client'

import { ArrowRight, BookOpen, CalendarClock, Sparkles } from 'lucide-react'
import Link from 'next/link'
import { LockinDocIcon } from '@/components/brand/LockinDocIcon'
import { examDays } from '@/lib/study-insights'
import { useEffect, useState } from 'react'

export default function OnboardingPage() {
  const [name, setName] = useState('')
  const [exam, setExam] = useState('')
  const [animate, setAnimate] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    void (async () => {
      const sessionRes = await fetch('/api/auth/session', { credentials: 'include' })
      const session = await sessionRes.json()
      if (sessionRes.status === 503) {
        setError('Connection problem. Refresh to continue.')
        return
      }
      if (!session.ok) {
        window.location.replace('/')
        return
      }
      if (session.accessToken) sessionStorage.setItem('pb', session.accessToken)
      if (sessionStorage.getItem('pbWelcome') === 'new') {
        setAnimate(true)
        sessionStorage.setItem('pbWelcome', 'shown')
      }
      fetch('/api/study', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ op: 'load' }),
      })
      .then((r) => r.json())
      .then((d) => {
        if (d.demoOnboarded) { window.location.replace('/study'); return }
        if (d.fullName) setName(String(d.fullName).trim().split(/\s+/)[0])
        if (d.exam) setExam(d.exam)
      })
      .catch(() => null)
    })()
  }, [])

  const days = examDays(exam)

  async function continueToStudy() {
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/study', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ op: 'onboard' }),
      })
      if (!response.ok) throw new Error()
      sessionStorage.removeItem('pbWelcome')
      window.location.replace('/study')
    } catch { setError('We couldn’t finish setup. Try again, or open your study space.'); setBusy(false) }
  }

  return (
    <main className="pb-welcome">
      <section className={`pb-panel pb-welcome-card ${animate ? 'pb-welcome-animate' : ''}`}>
        <div className="pb-welcome-emblem"><LockinDocIcon size={88} /></div>
        <p className="pb-eyebrow">Final-year MBBS · Your study space</p>
        <h1>Welcome to LockinDoc{name ? `, ${name}` : ''}.</h1>
        <h2>Your journey to becoming a doctor continues here.</h2>
        <p>Practice with purpose, understand the reasoning, and prepare for your final-year examinations with confidence.</p>
        <div className="pb-welcome-facts">
          <span><BookOpen aria-hidden="true" /> 15 demo questions per module</span><span><Sparkles aria-hidden="true" /> 3 free Dr Cat requests</span>
          {days !== null && <span><CalendarClock aria-hidden="true" /> {days === 0 ? 'Exam day' : `${days} days to your exam`}</span>}
        </div>
        <button className="pb-button-primary" disabled={busy} onClick={() => void continueToStudy()}>{busy ? 'Opening your study space…' : 'Continue'} <ArrowRight aria-hidden="true" /></button>
        {error && <p className="pb-alert" role="alert">{error} <Link className="pb-link" href="/study">Open study space</Link></p>}
      </section>
    </main>
  )
}