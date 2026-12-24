import { AppError } from '@/lib/engine'
import { touchDeviceSession } from '@/server/device-sessions'
import { requireProfbankSession } from '@/server/require-session'
import { runStudy, type StudyBody } from '@/server/study'
import { getEnv } from '@/server/env'
import { NextResponse } from 'next/server'

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as StudyBody
    if (body.guest === true) {
      return NextResponse.json(
        { error: 'Create a free account to use the Profbank demo.' },
        { status: 400 },
      )
    }
    const bearer = req.headers.get('authorization')?.replace(/^Bearer /, '')
    const profbank = await requireProfbankSession()
    if (!profbank) {
      return NextResponse.json({ error: 'Sign in again on this device.' }, { status: 401 })
    }
    if (bearer) {
      const env = getEnv()
      const userRes = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
        headers: {
          apikey: env.SUPABASE_SERVICE_ROLE_KEY!,
          Authorization: 'Bearer ' + bearer,
        },
      })
      if (userRes.ok) {
        const user = await userRes.json()
        if (user.id !== profbank.userId) {
          return NextResponse.json(
            { error: 'Session mismatch. Sign in again.' },
            { status: 409 },
          )
        }
      }
    }
    const result = await runStudy(body, {
      userId: profbank.userId,
      token: bearer,
      deviceSessionId: profbank.sessionId,
    })
    void touchDeviceSession(profbank.sessionId)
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