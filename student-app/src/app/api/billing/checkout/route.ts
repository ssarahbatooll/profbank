import { NextResponse } from 'next/server'

export async function POST() {
  return NextResponse.json({ error: 'Payments are closed.' }, { status: 403 })
}
