'use client'

import { useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { PageIntro, StudySkeleton } from '@/components/study/StudyDesign'

type CheckoutPayload = {
  checkout: {
    orderId: string
    orderReference: string
    planCode: string
    amountPaisa: number
    renewalAmountPaisa: number | null
    promotional: boolean
    paymentInstructions?: Record<string, unknown>
    pricingLine?: string
  }
  paymentMethods: { code: string; display_name: string }[]
}

function CheckoutInner() {
  const params = useSearchParams()
  const plan = (params.get('plan') as 'standard' | 'medai' | null) ?? 'standard'
  const [payload, setPayload] = useState<CheckoutPayload | null>(null)
  const [error, setError] = useState('')
  const [step, setStep] = useState<'review' | 'pay' | 'done'>('review')
  const [method, setMethod] = useState('manual_bank')
  const [txn, setTxn] = useState('')
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      setError('')
      const r = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planCode: plan }),
      })
      const json = await r.json()
      if (cancelled) return
      if (!r.ok) setError(json.error || 'Checkout unavailable')
      else setPayload(json)
    })()
    return () => {
      cancelled = true
    }
  }, [plan])

  const instructions = payload?.checkout.paymentInstructions

  async function submitManual() {
    if (!payload) return
    setBusy(true)
    setError('')
    try {
      const r = await fetch('/api/billing/manual-submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: payload.checkout.orderId,
          transactionReference: txn,
          paymentMethodCode: method,
          paymentDate,
        }),
      })
      const json = await r.json()
      if (!r.ok) setError(json.error || 'Submission failed')
      else setStep('done')
    } catch {
      setError('Connection error')
    } finally {
      setBusy(false)
    }
  }

  if (!payload && !error) return <StudySkeleton label="Preparing checkout" />

  return (
    <main className="pb-auth-shell pb-flow" style={{ maxWidth: 640, width: 'min(640px, calc(100% - 32px))' }}>
      <PageIntro
        label="Checkout"
        title={plan === 'medai' ? 'Profbank + MedAI' : 'Profbank Standard'}
        description="Full published MCQ access on both plans. MedAI adds question-specific AI help."
      />
      {error && <p className="pb-alert" role="alert">{error}</p>}
      {payload && step === 'review' && (
        <section className="pb-panel pb-flow">
          <h2>Review order</h2>
          <p className="pb-helper">
            Order reference: <strong>{payload.checkout.orderReference}</strong>
          </p>
          <p className="pb-price">Rs. {Math.floor(payload.checkout.amountPaisa / 100).toLocaleString()}</p>
          {payload.checkout.promotional && payload.checkout.renewalAmountPaisa && (
            <p className="pb-helper">
              Pay Rs. {Math.floor(payload.checkout.amountPaisa / 100).toLocaleString()} today, then Rs.{' '}
              {Math.floor(payload.checkout.renewalAmountPaisa / 100).toLocaleString()}/month.
            </p>
          )}
          <button type="button" className="pb-button-primary" onClick={() => setStep('pay')}>
            Continue
          </button>
        </section>
      )}
      {payload && step === 'pay' && (
        <section className="pb-panel pb-flow">
          <h2>Complete payment</h2>
          {instructions?.instructions != null && (
            <p className="pb-callout">{String(instructions.instructions)}</p>
          )}
          {instructions?.accountDetails != null && (
            <pre className="pb-helper" style={{ whiteSpace: 'pre-wrap' }}>
              {String(instructions.accountDetails)}
            </pre>
          )}
          {!instructions?.instructions && !instructions?.accountDetails && (
            <p className="pb-callout">
              Payment instructions are not configured yet. Your administrator can add merchant details in the admin
              portal. You can still submit your transaction reference once you have paid externally.
            </p>
          )}
          <label>
            Payment method
            <select
              className="pb-input"
              value={method}
              onChange={(e) => setMethod(e.target.value)}
            >
              {payload.paymentMethods.map((m) => (
                <option key={m.code} value={m.code}>
                  {m.display_name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Transaction reference
            <input
              className="pb-input"
              required
              value={txn}
              onChange={(e) => setTxn(e.target.value)}
              placeholder="As shown on your bank or wallet receipt"
            />
          </label>
          <label>
            Payment date
            <input
              className="pb-input"
              type="date"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
            />
          </label>
          <p className="pb-helper">
            Uploading a screenshot does not activate your account. An administrator will verify settled funds before
            access is granted.
          </p>
          <div className="pb-actions">
            <button
              type="button"
              className="pb-button-primary"
              disabled={busy || !txn.trim()}
              onClick={() => void submitManual()}
            >
              {busy ? 'Submitting…' : 'Submit for verification'}
            </button>
            <button type="button" className="pb-button-ghost" onClick={() => setStep('review')}>
              Back
            </button>
          </div>
        </section>
      )}
      {step === 'done' && (
        <section className="pb-panel pb-flow">
          <h2>Awaiting verification</h2>
          <p className="pb-helper">
            We received your payment details. You will be notified when an administrator verifies settlement and
            activates your subscription.
          </p>
          <Link href="/account/billing" className="pb-button-primary">
            View billing status
          </Link>
        </section>
      )}
      <Link href="/account/billing" className="pb-link">
        Back to billing
      </Link>
    </main>
  )
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<StudySkeleton label="Loading checkout" />}>
      <CheckoutInner />
    </Suspense>
  )
}