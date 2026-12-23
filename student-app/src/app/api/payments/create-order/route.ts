import { AppError } from '@/lib/engine'
import { createCheckoutSession, listEnabledPaymentMethods } from '@/server/billing/orchestrator'
import { readSessionCookie } from '@/server/session'
import { NextResponse } from 'next/server'
import { z } from 'zod'

const schema = z.object({ tier: z.enum(['standard', 'medai']) })

/** Legacy alias — prefer POST /api/billing/checkout */
export async function POST(req: Request) {
  try {
    const session = await readSessionCookie()
    if (!session) throw new AppError('Sign in to continue.')

    const { tier } = schema.parse(await req.json())
    const checkout = await createCheckoutSession({
      studentId: session.uid,
      planCode: tier,
      idempotencyKey: `legacy-${session.uid}-${tier}-${new Date().toISOString().slice(0, 10)}`,
    })
    const methods = await listEnabledPaymentMethods()

    return NextResponse.json({
      orderId: checkout.orderId,
      orderReference: checkout.orderReference,
      amountPkr: Math.floor(checkout.amountPaisa / 100),
      amountPaisa: checkout.amountPaisa,
      checkoutUrl: checkout.checkoutUrl,
      pricingLine: checkout.promotional
        ? checkout.renewalAmountPaisa
          ? `Pay Rs. ${Math.floor(checkout.amountPaisa / 100).toLocaleString()} today, then Rs. ${Math.floor(checkout.renewalAmountPaisa / 100).toLocaleString()}/month.`
          : undefined
        : undefined,
      manualCheckout: true,
      paymentMethods: methods,
      message: 'Order created. Complete payment using the instructions in Billing, then submit your transaction reference.',
    })
  } catch (e) {
    const message = e instanceof AppError ? e.message : 'Payment unavailable'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}