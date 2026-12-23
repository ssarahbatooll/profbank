import { AppError } from '@/lib/engine'
import { createCheckoutSession, listEnabledPaymentMethods } from '@/server/billing/orchestrator'
import { readSessionCookie } from '@/server/session'
import { NextResponse } from 'next/server'
import { z } from 'zod'

const schema = z.object({
  planCode: z.enum(['standard', 'medai']),
  idempotencyKey: z.string().min(8).max(120).optional(),
  providerCode: z.string().optional(),
  paymentMethodCode: z.string().optional(),
})

export async function POST(req: Request) {
  try {
    const session = await readSessionCookie()
    if (!session) throw new AppError('Sign in to continue.')

    const body = schema.parse(await req.json())
    const idempotencyKey =
      body.idempotencyKey ?? `checkout-${session.uid}-${body.planCode}-${new Date().toISOString().slice(0, 10)}`

    const checkout = await createCheckoutSession({
      studentId: session.uid,
      planCode: body.planCode,
      idempotencyKey,
      providerCode: body.providerCode,
      paymentMethodCode: body.paymentMethodCode,
    })

    const methods = await listEnabledPaymentMethods()

    return NextResponse.json({ checkout, paymentMethods: methods })
  } catch (e) {
    const message = e instanceof AppError ? e.message : 'Checkout unavailable'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}