import { AppError } from '@/lib/engine'
import { submitManualPayment } from '@/server/billing/orchestrator'
import { readSessionCookie } from '@/server/session'
import { NextResponse } from 'next/server'
import { z } from 'zod'

const schema = z.object({
  orderId: z.string().uuid(),
  transactionReference: z.string().min(3).max(120),
  paymentMethodCode: z.string().min(3).max(40),
  paymentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().max(500).optional(),
  proofStoragePath: z.string().max(300).optional(),
})

export async function POST(req: Request) {
  try {
    const session = await readSessionCookie()
    if (!session) throw new AppError('Sign in to continue.')

    const body = schema.parse(await req.json())
    await submitManualPayment({
      studentId: session.uid,
      ...body,
    })
    return NextResponse.json({ ok: true })
  } catch (e) {
    const message = e instanceof AppError ? e.message : 'Could not submit payment details'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}