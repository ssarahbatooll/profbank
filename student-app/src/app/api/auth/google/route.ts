import { appOrigin } from '@/server/supabase-server'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const origin = appOrigin(request)
  return NextResponse.redirect(`${origin}/?error=google_closed`)
}
