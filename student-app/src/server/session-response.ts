import { SESSION_REVOKED_MESSAGE, type SessionErrorCode } from '@/lib/session-codes'
import { NextResponse } from 'next/server'
import type { LockinDocSessionDenial } from './require-session'

export function jsonSessionDenied(denial: LockinDocSessionDenial) {
  const status = denial.code === 'SESSION_REVOKED' ? 409 : 401
  return NextResponse.json(
    { error: denial.message, code: denial.code as SessionErrorCode },
    { status },
  )
}

export function jsonServiceUnavailable(message = 'Connection problem. Try again in a moment.') {
  return NextResponse.json({ error: message, code: 'SERVICE_UNAVAILABLE' }, { status: 503 })
}

export { SESSION_REVOKED_MESSAGE }