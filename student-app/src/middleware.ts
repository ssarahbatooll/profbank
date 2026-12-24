import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

/**
 * Supabase sometimes redirects OAuth to the Site URL root (`/?code=`) instead of
 * `/auth/callback`. Forward the code so exchangeCodeForSession still runs.
 */
export function middleware(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl
  if (!searchParams.get('code') || searchParams.get('error')) {
    return NextResponse.next()
  }
  if (pathname === '/auth/callback') {
    return NextResponse.next()
  }

  const dest = request.nextUrl.clone()
  dest.pathname = '/auth/callback'
  return NextResponse.redirect(dest)
}

export const config = {
  matcher: ['/', '/register', '/admin/login'],
}