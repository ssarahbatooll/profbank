'use client'

import Link from 'next/link'
import { AlertCircle } from 'lucide-react'

export default function AdminError({ reset }: { reset: () => void }) {
  return <section className="pb-panel pb-empty" role="alert">
    <span className="pb-icon-tile"><AlertCircle aria-hidden="true" /></span>
    <h1 className="pb-page-title">This page couldn’t be loaded</h1>
    <p>Try loading the latest records again, or return to the dashboard.</p>
    <div className="pb-actions"><button className="pb-button-primary" onClick={reset}>Try again</button>
      <Link className="pb-button-ghost" href="/admin/dashboard">Admin dashboard</Link></div>
  </section>
}
