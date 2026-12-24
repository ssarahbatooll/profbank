import { SIGNUP_CLOSED_MESSAGE } from '@/server/private-access'
import { NextResponse } from 'next/server'

export async function POST() {
  return NextResponse.json({ error: SIGNUP_CLOSED_MESSAGE }, { status: 403 })
}
