import { AppError } from '@/lib/engine'
import { getStudentBillingSummary } from '@/server/billing/summary'
import { readSessionCookie } from '@/server/session'
import { adminRest } from '@/server/admin/rest'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const session = await readSessionCookie()
    if (!session) throw new AppError('Sign in to continue.')

    const users = await adminRest<{ plan: string; expires: string | null }[]>(
      `pb_users?id=eq.${session.uid}&select=plan,expires&limit=1`,
    )
    const user = users[0]
    if (!user) throw new AppError('Account not found.')

    const summary = await getStudentBillingSummary(session.uid, user.plan, user.expires ?? null)
    return NextResponse.json(summary)
  } catch (e) {
    const message = e instanceof AppError ? e.message : 'Billing unavailable'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}