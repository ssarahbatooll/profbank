import { AppError } from '@/lib/engine'
import {
  listDeviceSessions,
  revokeDeviceSession,
  revokeAllDeviceSessions,
} from '@/server/device-sessions'
import { readSessionCookie } from '@/server/session'
import { NextResponse } from 'next/server'

export async function GET() {
  const session = await readSessionCookie()
  if (!session) {
    return NextResponse.json({ error: 'Sign in again.' }, { status: 401 })
  }
  const devices = await listDeviceSessions(session.uid)
  return NextResponse.json({
    devices: devices.map((d) => ({
      ...d,
      current: d.id === session.sid,
    })),
  })
}

export async function DELETE(req: Request) {
  try {
    const session = await readSessionCookie()
    if (!session) throw new AppError('Sign in again.')

    const body = (await req.json()) as { sessionId?: string; all?: boolean }
    if (body.all) {
      const n = await revokeAllDeviceSessions(session.uid)
      return NextResponse.json({ revoked: n })
    }
    if (!body.sessionId) throw new AppError('Missing device id.')
    if (body.sessionId === session.sid) {
      throw new AppError('Use sign out for this device.')
    }
    const ok = await revokeDeviceSession(session.uid, body.sessionId)
    if (!ok) throw new AppError('Device not found.')
    return NextResponse.json({ ok: true })
  } catch (e) {
    const message = e instanceof AppError ? e.message : 'Could not revoke device'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}