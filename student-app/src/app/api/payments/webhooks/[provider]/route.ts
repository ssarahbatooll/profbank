import { getPaymentProvider } from '@/server/billing/providers/registry'
import { adminRest } from '@/server/billing/db'
import { activateVerifiedOrder } from '@/server/billing/orchestrator'
import { NextResponse } from 'next/server'

type Params = { params: Promise<{ provider: string }> }

export async function POST(req: Request, { params }: Params) {
  const { provider: providerCode } = await params
  const provider = getPaymentProvider(providerCode)
  if (!provider?.normalizePaymentEvent || !provider.verifyNotification) {
    return NextResponse.json({ error: 'Provider not configured' }, { status: 404 })
  }

  const bodyText = await req.text()
  const verified = await provider.verifyNotification(req.headers, bodyText)
  if (!verified) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let payload: unknown
  try {
    payload = JSON.parse(bodyText)
  } catch {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 })
  }

  const normalized = provider.normalizePaymentEvent(payload)
  if (!normalized) {
    return NextResponse.json({ ok: true, ignored: true })
  }

  const idempotencyKey = `${providerCode}:${normalized.externalId}`
  try {
    await adminRest('pb_payment_webhook_events', {
      method: 'POST',
      body: {
        provider_code: providerCode,
        external_event_id: normalized.externalId,
        idempotency_key: idempotencyKey,
        payload,
        normalized_type: normalized.type,
        processing_status: 'received',
        order_id: normalized.orderId ?? null,
      },
      prefer: 'resolution=ignore-duplicates,return=minimal',
    })
  } catch {
    return NextResponse.json({ ok: true, duplicate: true })
  }

  if (
    normalized.type === 'payment_succeeded' &&
    normalized.orderId &&
    normalized.amountPaisa != null
  ) {
    try {
      await activateVerifiedOrder({
        orderId: normalized.orderId,
        operatorId: '00000000-0000-0000-0000-000000000000',
        transactionReference: normalized.externalId,
        paidAmountPkr: Math.floor(normalized.amountPaisa / 100),
        reason: `Webhook ${providerCode}`,
      })
      await adminRest(`pb_payment_webhook_events?idempotency_key=eq.${encodeURIComponent(idempotencyKey)}`, {
        method: 'PATCH',
        body: { processing_status: 'processed', processed_at: new Date().toISOString() },
        prefer: 'return=minimal',
      })
    } catch {
      await adminRest(`pb_payment_webhook_events?idempotency_key=eq.${encodeURIComponent(idempotencyKey)}`, {
        method: 'PATCH',
        body: { processing_status: 'failed', error: 'activation_failed' },
        prefer: 'return=minimal',
      })
    }
  }

  return NextResponse.json({ ok: true })
}