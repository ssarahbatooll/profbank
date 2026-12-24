import { AppError } from '@/lib/engine'
import { adminRest, adminRpc } from './db'
import { issueInvoice } from './invoices'
import { paisaToPkr } from './money'
import { notifyStudent } from './notifications'
import { quoteOrder } from './pricing'
import { resolveCheckoutProvider } from './providers/registry'
import type { CheckoutSession, PlanCode } from './types'

type PaymentOrderRow = {
  id: string
  student_id: string
  plan: string
  expected_amount_pkr: number
  amount_paisa: number | null
  verification_status: string
  provider_status: string
  order_reference: string | null
  idempotency_key: string | null
  promotion_id: string | null
  provider_code: string | null
}

function orderReference(): string {
  const d = new Date()
  const y = d.getUTCFullYear()
  const m = String(d.getUTCMonth() + 1).padStart(2, '0')
  const day = String(d.getUTCDate()).padStart(2, '0')
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase()
  return `PB-${y}${m}${day}-${suffix}`
}

async function findReusablePendingOrder(
  studentId: string,
  planCode: PlanCode,
  idempotencyKey: string,
): Promise<PaymentOrderRow | null> {
  const byKey = await adminRest<PaymentOrderRow[]>(
    `pb_payment_orders?student_id=eq.${studentId}&idempotency_key=eq.${encodeURIComponent(idempotencyKey)}&verification_status=eq.pending&select=id,student_id,plan,expected_amount_pkr,amount_paisa,verification_status,provider_status,order_reference,idempotency_key,promotion_id,provider_code&limit=1`,
  ).catch(() => [] as PaymentOrderRow[])
  if (byKey[0]) return byKey[0]

  const pending = await adminRest<PaymentOrderRow[]>(
    `pb_payment_orders?student_id=eq.${studentId}&plan=eq.${planCode}&verification_status=eq.pending&provider_status=in.(pending,processing,under_review)&order=created_at.desc&select=id,student_id,plan,expected_amount_pkr,amount_paisa,verification_status,provider_status,order_reference,idempotency_key,promotion_id,provider_code&limit=1`,
  ).catch(() => [] as PaymentOrderRow[])
  return pending[0] ?? null
}

export async function createCheckoutSession(input: {
  studentId: string
  planCode: PlanCode
  idempotencyKey: string
  providerCode?: string
  paymentMethodCode?: string
}): Promise<CheckoutSession> {
  const quote = await quoteOrder(input.studentId, input.planCode)
  if (!quote.checkoutAllowed) {
    throw new AppError(quote.blockReason ?? 'Checkout is unavailable until pricing is configured.')
  }

  const provider = resolveCheckoutProvider(input.providerCode)
  const reused = await findReusablePendingOrder(input.studentId, input.planCode, input.idempotencyKey)
  if (reused?.order_reference) {
    const amountPkr = paisaToPkr(quote.amountPaisa)
    if (reused.amount_paisa !== quote.amountPaisa || reused.expected_amount_pkr !== amountPkr) {
      await adminRest(`pb_payment_orders?id=eq.${reused.id}`, {
        method: 'PATCH',
        body: {
          expected_amount_pkr: amountPkr,
          amount_paisa: quote.amountPaisa,
          promotion_id: quote.promotionId,
          metadata: {
            list_price_paisa: quote.listPricePaisa,
            discount_paisa: quote.discountPaisa,
            renewal_amount_paisa: quote.renewalAmountPaisa,
          },
        },
        prefer: 'return=minimal',
      })
    }
    const session = await provider.createCheckout({
      studentId: input.studentId,
      planCode: input.planCode,
      idempotencyKey: input.idempotencyKey,
      paymentMethodCode: input.paymentMethodCode,
      quote,
    })
    return {
      ...session,
      orderId: reused.id,
      orderReference: reused.order_reference,
      existingPending: true,
      amountPaisa: quote.amountPaisa,
    }
  }

  const ref = orderReference()
  const amountPkr = paisaToPkr(quote.amountPaisa)
  const rows = await adminRest<{ id: string }[]>('pb_payment_orders', {
    method: 'POST',
    body: {
      student_id: input.studentId,
      plan: input.planCode,
      expected_amount_pkr: amountPkr,
      amount_paisa: quote.amountPaisa,
      currency: 'PKR',
      order_reference: ref,
      idempotency_key: input.idempotencyKey,
      payment_method_code: input.paymentMethodCode ?? null,
      provider_code: provider.code,
      promotion_id: quote.promotionId,
      provider_status: 'pending',
      verification_status: 'pending',
      metadata: {
        list_price_paisa: quote.listPricePaisa,
        discount_paisa: quote.discountPaisa,
        renewal_amount_paisa: quote.renewalAmountPaisa,
      },
    },
    prefer: 'return=representation',
  })

  const orderId = rows[0]?.id
  if (!orderId) throw new AppError('Could not create order.')

  const session = await provider.createCheckout({
    studentId: input.studentId,
    planCode: input.planCode,
    idempotencyKey: input.idempotencyKey,
    paymentMethodCode: input.paymentMethodCode,
    quote,
  })

  return { ...session, orderId, orderReference: ref }
}

export async function submitManualPayment(input: {
  studentId: string
  orderId: string
  transactionReference: string
  paymentMethodCode: string
  paymentDate: string
  proofStoragePath?: string
  notes?: string
}) {
  const orders = await adminRest<PaymentOrderRow[]>(
    `pb_payment_orders?id=eq.${input.orderId}&student_id=eq.${input.studentId}&select=id,student_id,plan,expected_amount_pkr,amount_paisa,verification_status,provider_status,order_reference&limit=1`,
  )
  const order = orders[0]
  if (!order) throw new AppError('Order not found.')
  if (order.verification_status === 'verified') throw new AppError('This order is already verified.')
  const ref = input.transactionReference.trim().toUpperCase()
  if (!ref) throw new AppError('Transaction reference is required.')

  const dupe = await adminRest<{ id: string }[]>(
    `pb_manual_payment_submissions?transaction_reference=eq.${encodeURIComponent(ref)}&select=id&limit=1`,
  ).catch(() => [] as { id: string }[])
  if (dupe.length) throw new AppError('This transaction reference was already submitted.')

  await adminRest('pb_manual_payment_submissions', {
    method: 'POST',
    body: {
      order_id: input.orderId,
      student_id: input.studentId,
      transaction_reference: ref,
      payment_method_code: input.paymentMethodCode,
      payment_date: input.paymentDate,
      proof_storage_path: input.proofStoragePath ?? null,
      notes: input.notes ?? null,
      status: 'awaiting_verification',
    },
    prefer: 'return=minimal',
  })

  await adminRest(`pb_payment_orders?id=eq.${input.orderId}`, {
    method: 'PATCH',
    body: {
      provider_status: 'under_review',
      verification_status: 'pending',
    },
    prefer: 'return=minimal',
  })

  await notifyStudent(
    input.studentId,
    'payment_pending',
    'Payment submitted',
    `We received your payment details for order ${order.order_reference ?? input.orderId}. An administrator will verify settlement before access is activated.`,
    `manual-submit-${input.orderId}`,
  )
}

export async function activateVerifiedOrder(input: {
  orderId: string
  operatorId: string
  transactionReference: string
  paidAmountPkr: number
  reason: string
}) {
  const orders = await adminRest<
    (PaymentOrderRow & {
      metadata: { discount_paisa?: number; list_price_paisa?: number }
    })[]
  >(
    `pb_payment_orders?id=eq.${input.orderId}&select=id,student_id,plan,expected_amount_pkr,amount_paisa,verification_status,provider_status,order_reference,promotion_id,metadata&limit=1`,
  )
  const order = orders[0]
  if (!order) throw new Error('Order not found')
  if (order.verification_status === 'verified') {
    return { alreadyVerified: true as const, subscriptionId: null }
  }

  const expectedPkr =
    order.amount_paisa != null ? paisaToPkr(order.amount_paisa) : order.expected_amount_pkr
  if (input.paidAmountPkr !== expectedPkr) {
    throw new Error('Paid amount does not match order')
  }

  const receipt = input.transactionReference.trim().toUpperCase()
  const amountPaisa = order.amount_paisa ?? expectedPkr * 100

  let subscriptionId: string | null = null
  try {
    subscriptionId = await adminRpc<string>('pb_billing_activate_paid_period', {
      p_student_id: order.student_id,
      p_operator_id: input.operatorId,
      p_plan: order.plan,
      p_receipt: receipt,
      p_amount_paisa: amountPaisa,
      p_order_id: order.id,
      p_reason: input.reason,
    })
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    if (msg.includes('duplicate_receipt')) throw new Error('Transaction reference already used')
    if (msg.includes('pb_billing_activate') || msg.includes('404') || msg.includes('Could not find')) {
      const { getEnv } = await import('@/server/env')
      const env = getEnv()
      const renewal =
        order.plan === 'standard'
          ? Number(env.STANDARD_RENEWAL) || input.paidAmountPkr
          : Number(env.MEDAI_RENEWAL) || input.paidAmountPkr
      await adminRpc('pb_pay', {
        uid: order.student_id,
        operator_id: input.operatorId,
        txn: receipt,
        tier: order.plan,
        pkr: input.paidAmountPkr,
        renewal,
      })
    } else {
      throw e
    }
  }

  if (order.promotion_id) {
    await adminRest('pb_promotion_redemptions', {
      method: 'POST',
      body: {
        promotion_id: order.promotion_id,
        student_id: order.student_id,
        order_id: order.id,
      },
      prefer: 'resolution=ignore-duplicates,return=minimal',
    }).catch(() => null)
  }

  await adminRest(`pb_payment_orders?id=eq.${input.orderId}`, {
    method: 'PATCH',
    body: {
      merchant_txn_id: receipt,
      paid_amount_pkr: input.paidAmountPkr,
      provider_status: 'successful',
      verification_status: 'verified',
      verified_by: input.operatorId,
      verified_at: new Date().toISOString(),
      notes: input.reason,
    },
    prefer: 'return=minimal',
  })

  const subs = await adminRest<
    { current_period_start: string; current_period_end: string }[]
  >(
    `pb_subscriptions?id=eq.${subscriptionId}&select=current_period_start,current_period_end&limit=1`,
  ).catch(() => [])
  const sub = subs[0]

  await issueInvoice({
    studentId: order.student_id,
    orderId: order.id,
    subscriptionId: subscriptionId ?? undefined,
    planCode: order.plan as PlanCode,
    amountPaisa,
    discountPaisa: Number(order.metadata?.discount_paisa ?? 0),
    coverageStart: sub?.current_period_start ?? new Date().toISOString(),
    coverageEnd: sub?.current_period_end ?? new Date().toISOString(),
    receiptRef: receipt,
  })

  await adminRest(
    `pb_manual_payment_submissions?order_id=eq.${order.id}&status=eq.awaiting_verification`,
    {
      method: 'PATCH',
      body: {
        status: 'approved',
        reviewed_by: input.operatorId,
        reviewed_at: new Date().toISOString(),
      },
      prefer: 'return=minimal',
    },
  ).catch(() => null)

  await notifyStudent(
    order.student_id,
    'payment_approved',
    'Subscription active',
    'Your payment was verified and your subscription is now active.',
    `verified-${order.id}`,
  )

  return { alreadyVerified: false as const, subscriptionId }
}

export async function rejectManualPayment(input: {
  orderId: string
  operatorId: string
  reason: string
}) {
  await adminRest(`pb_payment_orders?id=eq.${input.orderId}`, {
    method: 'PATCH',
    body: {
      provider_status: 'failed',
      verification_status: 'rejected',
      verified_by: input.operatorId,
      verified_at: new Date().toISOString(),
      notes: input.reason,
    },
    prefer: 'return=minimal',
  })
  await adminRest(
    `pb_manual_payment_submissions?order_id=eq.${input.orderId}&status=eq.awaiting_verification`,
    {
      method: 'PATCH',
      body: {
        status: 'rejected',
        rejection_reason: input.reason,
        reviewed_by: input.operatorId,
        reviewed_at: new Date().toISOString(),
      },
      prefer: 'return=minimal',
    },
  ).catch(() => null)

  const orders = await adminRest<{ student_id: string }[]>(
    `pb_payment_orders?id=eq.${input.orderId}&select=student_id&limit=1`,
  )
  if (orders[0]) {
    await notifyStudent(
      orders[0].student_id,
      'payment_rejected',
      'Payment could not be verified',
      input.reason,
      `rejected-${input.orderId}`,
    )
  }
}

export async function listEnabledPaymentMethods() {
  try {
    const rows = await adminRest<
      { code: string; display_name: string; enabled: boolean; sort_order: number }[]
    >('pb_payment_methods?enabled=eq.true&order=sort_order.asc&select=code,display_name,enabled,sort_order')
    const allowMock = process.env.BILLING_MOCK_CHECKOUT === 'true' || process.env.PAYMENT_SANDBOX === 'true'
    return rows.filter((m) => m.code !== 'mock' || allowMock)
  } catch {
    return [
      { code: 'manual_bank', display_name: 'Bank transfer', enabled: true, sort_order: 10 },
      { code: 'manual_wallet', display_name: 'Mobile wallet', enabled: true, sort_order: 20 },
      { code: 'manual_raast', display_name: 'Raast', enabled: true, sort_order: 30 },
      { code: 'manual_other', display_name: 'Other', enabled: true, sort_order: 40 },
    ]
  }
}