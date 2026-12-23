import { AppError } from '@/lib/engine'
import { readSessionCookie } from '@/server/session'
import { runStudy, type StudyBody } from '@/server/study'
import { NextResponse } from 'next/server'

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as StudyBody
    const auth = req.headers.get('authorization')?.replace(/^Bearer /, '')
    const session = await readSessionCookie()
    const token = auth || undefined
    if (body.guest !== true && token && session) {
      const userRes = await fetch(
        process.env.SUPABASE_URL + '/auth/v1/user',
        {
          headers: {
            apikey: process.env.SUPABASE_SERVICE_ROLE_KEY!,
            Authorization: 'Bearer ' + token,
          },
        },
      )
      if (userRes.ok) {
        const user = await userRes.json()
        if (user.id !== session.uid) {
          return NextResponse.json(
            { error: 'Signed in on another device. Please sign in again.' },
            { status: 409 },
          )
        }
      }
    }
    if (body.guest !== true && token && !session) {
      return NextResponse.json(
        { error: 'Sign in again on this device.' },
        { status: 401 },
      )
    }
    const result = await runStudy(body, token, session?.gen)
    return NextResponse.json(result, {
      headers: { 'Cache-Control': 'no-store' },
    })
  } catch (e) {
    const message =
      e instanceof AppError || (e instanceof Error && (e as Error & { safe?: boolean }).safe)
        ? (e as Error).message
        : 'Service unavailable'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}