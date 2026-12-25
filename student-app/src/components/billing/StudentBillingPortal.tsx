'use client'

import {
  ArrowRight,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  Sparkles,
} from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { PageIntro, StudySkeleton } from '@/components/study/StudyDesign'

type BillingSummary = {
  plan: string
  paid: boolean
  statusLabel: string
  expiresDisplay: string | null
  daysRemaining: number
  nextPaymentLabel: string | null
  pendingOrderId: string | null
  quotes: {
    planCode: string
    payableLabel: string
    regularLabel: string | null
    promotional: boolean
    checkoutAllowed: boolean
    pricingLine: string | null
    blockReason?: string
  }[]
  orders: {
    id: string
    reference: string | null
    plan: string
    amountPkr: number
    providerStatus: string
    verificationStatus: string
    createdAt: string
  }[]
  payments: { receipt: string; amount: number; plan: string; created: string }[]
  invoices: {
    invoice_number: string
    amount_paisa: number
    issued_at: string | null
    status: string
  }[]
  notifications: { id: string; title: string; body: string; category: string; created_at: string }[]
}

export function StudentBillingPortal({ initialPlan }: { initialPlan?: string }) {
  const [data, setData] = useState<BillingSummary | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setError('')
    try {
      const r = await fetch('/api/billing/summary')
      const json = await r.json()
      if (!r.ok) setError(json.error || 'Could not load billing')
      else setData(json)
    } catch {
      setError('Connection error')
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const statusClass =
    data?.statusLabel === 'Active'
      ? 'pb-badge'
      : data?.statusLabel === 'Awaiting Verification'
        ? 'pb-callout'
        : data?.statusLabel === 'Expired'
          ? 'pb-alert'
          : 'pb-callout'

  return (
    <div className="pb-flow">
      <PageIntro
        label="Account"
        title="Billing"
        description="Manage your subscription, payments, and receipts. Access is activated only after verified settlement."
      />

      {!data && !error && <StudySkeleton label="Loading billing" />}
      {error && <p className="pb-alert" role="alert">{error}</p>}

      {data && (
        <>
          <section className="pb-panel pb-flow">
            <div className="pb-section-title">
              <h2>My subscription</h2>
              <span className={statusClass}>{data.statusLabel}</span>
            </div>
            <p className="pb-helper">
              Plan:{' '}
              <strong>
                {data.plan === 'medai'
                  ? 'LockinDoc + Dr Cat'
                  : data.plan === 'standard'
                    ? 'LockinDoc Standard'
                    : 'Demo'}
              </strong>
              {data.expiresDisplay &&
                ` · ${data.paid ? 'Renews / ends' : 'Access ended'} ${data.expiresDisplay}`}
              {data.daysRemaining > 0 && data.paid && ` · ${data.daysRemaining} days remaining`}
            </p>
            {data.nextPaymentLabel && (
              <p className="pb-helper">Next payment (renewal): {data.nextPaymentLabel}</p>
            )}
            <p className="pb-helper">Renewal method: Manual verification until a card gateway is connected.</p>
            <div className="pb-actions">
              <Link href="/checkout" className="pb-button-primary">
                {data.paid ? 'Renew or change plan' : 'Subscribe'} <ArrowRight aria-hidden="true" />
              </Link>
              {data.pendingOrderId && (
                <Link href={`/checkout?order=${data.pendingOrderId}`} className="pb-button-ghost">
                  Resume pending payment
                </Link>
              )}
            </div>
          </section>

          {initialPlan === 'medai' && data.paid && data.plan === 'medai' && (
            <section className="pb-panel pb-flow pb-card--accent">
              <h2>
                <Sparkles size={20} aria-hidden="true" /> Meet Dr Cat
              </h2>
              <p className="pb-helper">
                Your personal study companion for question-specific explanations. Usage limits reset each billing period.
              </p>
            </section>
          )}

          {!!data.notifications.length && (
            <section className="pb-panel pb-flow">
              <h2>Updates</h2>
              {data.notifications.slice(0, 5).map((n) => (
                <article key={n.id} className="pb-flow">
                  <p className="pb-eyebrow">{n.category.replace(/_/g, ' ')}</p>
                  <h3>{n.title}</h3>
                  <p className="pb-helper">{n.body}</p>
                </article>
              ))}
            </section>
          )}

          <section className="pb-panel pb-flow">
            <h2>
              <CreditCard size={20} aria-hidden="true" /> Payment history
            </h2>
            {!data.orders.length && !data.payments.length && (
              <p className="pb-helper">No payments yet.</p>
            )}
            {data.orders.map((o) => (
              <article key={o.id} className="pb-tool-row pb-panel" style={{ padding: '12px' }}>
                <div>
                  <p className="pb-eyebrow">{o.reference ?? o.id.slice(0, 8)}</p>
                  <p>
                    {o.plan === 'medai' ? 'LockinDoc + Dr Cat' : 'LockinDoc'} · Rs.{' '}
                    {o.amountPkr.toLocaleString()}
                  </p>
                  <p className="pb-helper">
                    <Clock size={14} aria-hidden="true" />{' '}
                    {new Date(o.createdAt).toLocaleDateString('en-PK', { timeZone: 'Asia/Karachi' })} ·{' '}
                    {o.verificationStatus} / {o.providerStatus}
                  </p>
                </div>
              </article>
            ))}
            {data.payments.map((p) => (
              <article key={p.receipt} className="pb-helper">
                Receipt {p.receipt} · Rs. {p.amount.toLocaleString()} · {p.plan} ·{' '}
                {new Date(p.created).toLocaleDateString('en-PK', { timeZone: 'Asia/Karachi' })}
              </article>
            ))}
          </section>

          {!!data.invoices.length && (
            <section className="pb-panel pb-flow">
              <h2>
                <FileText size={20} aria-hidden="true" /> Receipts
              </h2>
              {data.invoices.map((inv) => (
                <p key={inv.invoice_number} className="pb-helper">
                  {inv.invoice_number} · Rs. {Math.floor(inv.amount_paisa / 100).toLocaleString()} ·{' '}
                  {inv.status}
                  {inv.issued_at &&
                    ` · ${new Date(inv.issued_at).toLocaleDateString('en-PK', { timeZone: 'Asia/Karachi' })}`}
                </p>
              ))}
            </section>
          )}

          <div className="pb-two-col">
            {data.quotes.map((q) => (
              <section
                key={q.planCode}
                className={`pb-panel pb-plan pb-flow ${q.planCode === 'medai' ? 'pb-card--accent' : ''}`}
              >
                <h3>{q.planCode === 'medai' ? 'LockinDoc + Dr Cat' : 'LockinDoc Standard'}</h3>
                <p className="pb-price">{q.payableLabel}</p>
                {q.pricingLine && <p className="pb-helper">{q.pricingLine}</p>}
                {!q.checkoutAllowed && (
                  <p className="pb-alert" role="status">
                    {q.blockReason ?? 'Checkout unavailable'}
                  </p>
                )}
                {q.checkoutAllowed && (
                  <Link
                    href={`/checkout?plan=${q.planCode}`}
                    className="pb-button-primary"
                    onClick={() => setBusy(true)}
                  >
                    {busy ? 'Loading…' : 'Continue to checkout'}
                  </Link>
                )}
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

export function PaymentSuccessView({ name }: { name?: string }) {
  return (
    <main className="pb-auth-shell pb-flow" style={{ maxWidth: 520, textAlign: 'center' }}>
      <div className="pb-success-mark" aria-hidden="true">
        <CheckCircle2 size={48} />
      </div>
      <h1 className="pb-page-title">
        Welcome{name ? `, ${name}` : ''}!
      </h1>
      <p className="pb-helper">Your subscription is active. Let&apos;s get you exam-ready.</p>
      <div className="pb-actions" style={{ justifyContent: 'center' }}>
        <Link href="/study" className="pb-button-primary">
          Start studying
        </Link>
        <Link href="/account/billing" className="pb-button-ghost">
          View receipt
        </Link>
      </div>
    </main>
  )
}