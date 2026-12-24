import { NextResponse } from 'next/server'

export async function GET() {
  return NextResponse.json({ error: 'Payments are closed.' }, { status: 403 })
}
