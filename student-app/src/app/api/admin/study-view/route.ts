import { getAdminContext, setAdminStudyViewCookie } from '@/server/admin/context'
import { NextResponse } from 'next/server'

export async function GET(req: Request) {
  const url = new URL(req.url)
  if (url.searchParams.get('leave') === '1') {
    await setAdminStudyViewCookie(false)
    return NextResponse.redirect(new URL('/admin/dashboard', req.url))
  }
  const ctx = await getAdminContext()
  if (!ctx) {
    return NextResponse.redirect(new URL('/admin/login', req.url))
  }
  await setAdminStudyViewCookie(true)
  return NextResponse.redirect(new URL('/study', req.url))
}