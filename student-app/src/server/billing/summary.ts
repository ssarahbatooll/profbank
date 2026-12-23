import { isPaid } from '@/lib/entitlements'
import { studyDate } from '@/lib/study-insights'
import { adminRest } from './db'
import { formatPkr, paisaToPkr } from './money'
import { quoteOrder } from './pricing'
import type { PlanCode } from './types'

export async function getStudentBillingSummary(studentId: string, plan: string, expires: string | null) {
  const paid = isPaid(plan as 'demo' | 'standard' | 'medai', expires)
  const quotes = await Promise.all(
    (['standard', 'medai'] as PlanCode[]).map(async (code) => ({
      code,
      quote: await quoteOrder(studentId, code),
    })),
  )

  type SubRow = {
    id: string
    plan_code: string
    status: string
    current_period_end: string | null
    renewal_at: string | null
    auto_renew: boolean
    payment_provider: string | null
  }
  let subscription: SubRow | null = null
  try {
    const subs = await adminRest<SubRow[]>(
      `pb_subscriptions?student_id=eq.${studentId}&order=created_at.desc&limit=1&select=id,plan_code,status,current_period_end,renewal_at,auto_renew,payment_provider`,
    )
    subscription = subs[0] ?? null
  } catch {
    subscription = null
  }

  const orders = await adminRest<
    {
      id: string
      order_reference: string | null
      plan: string
      expected_amount_pkr: number
      provider_status: string
      verification_status: string
      created_at: string
      amount_paisa: number | null
    }[]
  >(
    `pb_payment_orders?student_id=eq.${studentId}&order=created_at.desc&limit=20&select=id,order_reference,plan,expected_amount_pkr,provider_status,verification_status,created_at,amount_paisa`,
  ).catch(() => [])

  const payments = await adminRest<
    { receipt: string; amount: number; plan: string; created: string }[]
  >(`pb_payments?student=eq.${studentId}&order=created.desc&limit=20&select=receipt,amount,plan,created`).catch(
    () => [],
  )

  const invoices = await adminRest<
    {
      invoice_number: string
      amount_paisa: number
      discount_paisa: number
      issued_at: string | null
      status: string
    }[]
  >(
    `pb_invoices?student_id=eq.${studentId}&order=issued_at.desc&limit=20&select=invoice_number,amount_paisa,discount_paisa,issued_at,status`,
  ).catch(() => [])

  const notifications = await adminRest<
    { id: string; title: string; body: string; category: string; created_at: string; read_at: string | null }[]
  >(
    `pb_billing_notifications?student_id=eq.${studentId}&order=created_at.desc&limit=10&select=id,title,body,category,created_at,read_at`,
  ).catch(() => [])

  const endIso = subscription?.current_period_end ?? expires
  const daysRemaining =
    endIso && Date.parse(endIso) > Date.now()
      ? Math.ceil((Date.parse(endIso) - Date.now()) / 86400000)
      : 0

  let statusLabel = 'Demo'
  if (paid && plan !== 'demo') {
    statusLabel = daysRemaining <= 7 && daysRemaining > 0 ? 'Expiring Soon' : 'Active'
  } else if (plan !== 'demo' && expires) {
    statusLabel = 'Expired'
  }
  const pendingOrder = orders.find(
    (o) =>
      o.verification_status === 'pending' &&
      ['pending', 'processing', 'under_review'].includes(o.provider_status),
  )
  if (pendingOrder?.provider_status === 'under_review') statusLabel = 'Awaiting Verification'
  else if (pendingOrder) statusLabel = 'Awaiting Payment'

  const nextPlan = subscription?.plan_code ?? (paid ? plan : null)
  let nextPaymentPaisa: number | null = null
  if (nextPlan === 'standard' || nextPlan === 'medai') {
    const q = quotes.find((x) => x.code === nextPlan)?.quote
    nextPaymentPaisa = q?.renewalAmountPaisa ?? (q?.promotional ? q.amountPaisa : null)
  }

  return {
    plan,
    paid,
    statusLabel,
    expires: endIso,
    expiresDisplay: endIso ? studyDate(Date.parse(endIso)) : null,
    daysRemaining,
    subscription,
    quotes: quotes.map(({ code, quote }) => ({
      planCode: code,
      payablePaisa: quote.amountPaisa,
      payableLabel: formatPkr(quote.amountPaisa),
      regularPaisa: quote.renewalAmountPaisa,
      regularLabel: quote.renewalAmountPaisa ? formatPkr(quote.renewalAmountPaisa) : null,
      promotional: quote.promotional,
      checkoutAllowed: quote.checkoutAllowed,
      blockReason: quote.blockReason,
      pricingLine: quote.promotional
        ? quote.renewalAmountPaisa
          ? `Pay ${formatPkr(quote.amountPaisa)} today, then ${formatPkr(quote.renewalAmountPaisa)}/month.`
          : `Pay ${formatPkr(quote.amountPaisa)} today. Renewal price is not configured yet.`
        : quote.renewalAmountPaisa
          ? `${formatPkr(quote.amountPaisa)}/month`
          : null,
    })),
    nextPaymentLabel: nextPaymentPaisa ? formatPkr(nextPaymentPaisa) : null,
    orders: orders.map((o) => ({
      id: o.id,
      reference: o.order_reference,
      plan: o.plan,
      amountPkr: o.amount_paisa != null ? paisaToPkr(o.amount_paisa) : o.expected_amount_pkr,
      providerStatus: o.provider_status,
      verificationStatus: o.verification_status,
      createdAt: o.created_at,
    })),
    payments,
    invoices,
    notifications,
    pendingOrderId: pendingOrder?.id ?? null,
  }
}