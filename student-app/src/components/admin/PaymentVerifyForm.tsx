'use client'

import { useState } from 'react'
import { ReceiptText } from 'lucide-react'
import { useRouter } from 'next/navigation'

export function PaymentVerifyForm({
  orderId,
  plan,
  expectedPkr,
}: {
  orderId: string
  plan: string
  expectedPkr: number
}) {
  const [txn, setTxn] = useState('')
  const [amount, setAmount] = useState(String(expectedPkr))
  const [reason, setReason] = useState('')
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const router = useRouter()

  async function verify(event: React.FormEvent) {
    event.preventDefault()
    if (busy) return
    setErr('')
    setMsg('')
    if (!txn.trim() || !reason.trim()) {
      setErr('Merchant transaction ID and reason required.')
      return
    }
    setBusy(true)
    try {
    const r = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        op: 'verify_payment',
        orderId,
        merchantTxnId: txn.trim(),
        paidAmount: Number(amount),
        reason: reason.trim(),
      }),
    })
    const d = await r.json()
    if (!r.ok || d.error) setErr(d.error || 'Could not verify this order.')
    else {
      setMsg('Payment verified and plan activated.')
      router.refresh()
    }
    } catch { setErr('Connection interrupted. Refresh the orders and check this order’s status before retrying.') }
    finally { setBusy(false) }
  }

  return (
    <form className="pb-flow" onSubmit={verify}>
      <p className="pb-helper">
        {plan === 'medai' ? 'LockinDoc + Dr Cat' : 'LockinDoc'} · Expected Rs. {expectedPkr.toLocaleString()}
      </p>
      <p className="pb-callout">Match the payer, plan, and settled amount against the merchant record before activating access.</p>
      <div className="pb-form-grid"><label>Merchant transaction ID<input
        className="pb-input"
        required
        value={txn}
        onChange={(e) => setTxn(e.target.value)}
      /></label><label>Settled amount (PKR)<input
        type="number"
        className="pb-input"
        min={1}
        step={1}
        required
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
      /></label></div><label>Verification reason<input
        className="pb-input"
        required
        value={reason}
        onChange={(e) => setReason(e.target.value)}
      /></label>
      <button type="submit" className="pb-button-primary" disabled={busy || !!msg}>
        <ReceiptText aria-hidden="true" />{busy ? 'Verifying…' : 'Verify & activate'}
      </button>
      <button
        type="button"
        className="pb-button-ghost"
        disabled={busy || !!msg || !reason.trim()}
        onClick={async () => {
          if (busy || !reason.trim()) return
          setBusy(true)
          setErr('')
          try {
            const r = await fetch('/api/admin', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ op: 'reject_payment', orderId, reason: reason.trim() }),
            })
            const d = await r.json()
            if (!r.ok || d.error) setErr(d.error || 'Could not reject')
            else {
              setMsg('Payment rejected.')
              router.refresh()
            }
          } catch {
            setErr('Connection error')
          } finally {
            setBusy(false)
          }
        }}
      >
        Reject submission
      </button>
      {err && <p className="pb-alert" role="alert">{err}</p>}
      {msg && <p className="pb-helper" role="status">{msg}</p>}
    </form>
  )
}