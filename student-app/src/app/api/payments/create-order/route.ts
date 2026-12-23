import { AppError } from '@/lib/engine'
import { readSessionCookie } from '@/server/session'
import {
  createPaymentOrder,
  resolveCheckoutAmountPkr,
} from '@/server/payments/abhipay-adapter'
import { NextResponse } from 'next/server'
import { z } from 'zod'

const schema = z.object({ tier: z.enum(['standard', 'medai']) })

export async function POST(req: Request) {
  try {
    const session = await readSessionCookie()
    if (!session) throw new AppError('Sign in to continue.')

    const { tier } = schema.parse(await req.json())
    const amount = resolveCheckoutAmountPkr(
      tier,
      true,
      Number(process.env.STANDARD_RENEWAL) || null,
      Number(process.env.MEDAI_RENEWAL) || null,
    )
    if (!amount) throw new AppError('Pricing not configured.')

    const order = await createPaymentOrder({
      studentId: session.uid,
      tier,
      amountPkr: amount,
      firstMonth: true,
    })

    return NextResponse.json({
      orderId: order.orderId,
      amountPkr: amount,
      checkoutUrl: order.checkoutUrl,
      sandbox: order.sandbox,
      message: order.sandbox
        ? 'Sandbox mode — manual receipt activation applies until AbhiPay is live.'
        : undefined,
    })
  } catch (e) {
    const message = e instanceof AppError ? e.message : 'Payment unavailable'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}