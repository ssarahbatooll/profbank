'use client'

import Link from 'next/link'
import { ProfbankLogo } from '@/components/brand/ProfbankLogo'
import { useEffect, useState } from 'react'

export default function OnboardingPage() {
  const [name, setName] = useState('there')
  const [exam, setExam] = useState('')

  useEffect(() => {
    const t = sessionStorage.getItem('pb')
    if (!t) {
      window.location.href = '/register'
      return
    }
    fetch('/api/study', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t },
      body: JSON.stringify({ op: 'load' }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.username) setName(d.username)
        if (d.exam) setExam(d.exam)
      })
      .catch(() => null)
  }, [])

  const days =
    exam && /^\d{4}-\d\d-\d\d$/.test(exam)
      ? Math.max(0, Math.ceil((Date.parse(exam) - Date.now()) / 86400000))
      : null

  return (
    <main>
      <div className="pb-auth-shell" style={{ maxWidth: 520 }}>
        <div className="pb-auth-card">
          <ProfbankLogo />
          <p className="pb-eyebrow" style={{ marginTop: 20 }}>
            Welcome
          </p>
          <h1 className="pb-auth-title">Welcome to Profbank, {name}</h1>
          <p className="pb-helper">Your final-year preparation starts here.</p>
          <ul className="pb-helper">
            {days != null && <li>{days} days until your expected examination</li>}
            <li>35 free practice questions across all seven banks</li>
            <li>5 free MedAI requests (lifetime)</li>
            <li>Save progress on every device</li>
          </ul>
          <Link href="/study" className="pb-button-primary pb-button-block" style={{ display: 'flex' }}>
            Start practicing
          </Link>
          <Link href="/study" className="pb-link" style={{ display: 'block', textAlign: 'center', marginTop: 16 }}>
            Explore dashboard
          </Link>
        </div>
      </div>
    </main>
  )
}