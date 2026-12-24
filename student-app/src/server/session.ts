import { createHmac, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'
import type { NextResponse } from 'next/server'
import { getEnv } from './env'

const COOKIE = 'pb_session'
const REFRESH_COOKIE = 'pb_refresh'

/** Browser cookie lifetime. Sessions stay valid until the student signs out. */
export const SESSION_MAX_AGE = 60 * 60 * 24 * 400

export type SessionPayload = { uid: string; sid: string; exp: number; gen?: number }

function sign(payload: SessionPayload, secret: string) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url')
  const sig = createHmac('sha256', secret).update(body).digest('base64url')
  return `${body}.${sig}`
}

export function verifySessionToken(token: string, secret: string): SessionPayload | null {
  const [body, sig] = token.split('.')
  if (!body || !sig) return null
  const expected = createHmac('sha256', secret).update(body).digest('base64url')
  try {
    if (!timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null
  } catch {
    return null
  }
  const payload = JSON.parse(Buffer.from(body, 'base64url').toString()) as SessionPayload
  if (!payload.sid && payload.gen != null) {
    return null
  }
  if (!payload.sid) return null
  return payload
}

function sessionCookieOptions(secret: string, uid: string, sessionId: string) {
  const exp = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE
  const value = sign({ uid, sid: sessionId, exp }, secret)
  return {
    name: COOKIE,
    value,
    options: {
      httpOnly: true,
      sameSite: 'lax' as const,
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: SESSION_MAX_AGE,
    },
  }
}

export function applySessionCookie(response: NextResponse, uid: string, sessionId: string) {
  const secret = getEnv().SESSION_SECRET
  if (!secret) throw new Error('SESSION_SECRET is not configured')
  const { name, value, options } = sessionCookieOptions(secret, uid, sessionId)
  response.cookies.set(name, value, options)
}

export async function setSessionCookie(uid: string, sessionId: string) {
  const secret = getEnv().SESSION_SECRET
  if (!secret) throw new Error('SESSION_SECRET is not configured')
  const { name, value, options } = sessionCookieOptions(secret, uid, sessionId)
  const jar = await cookies()
  jar.set(name, value, options)
}

/** Rolling renewal while the student remains active (re-sign cookie, same sid). */
export async function renewSessionCookie(uid: string, sessionId: string) {
  const secret = getEnv().SESSION_SECRET
  if (!secret) return
  try {
    await setSessionCookie(uid, sessionId)
  } catch {
    return
  }
}

export async function clearSessionCookie() {
  const jar = await cookies()
  jar.delete(COOKIE)
  jar.delete(REFRESH_COOKIE)
}

const refreshCookieOptions = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge: SESSION_MAX_AGE,
}

export function applyRefreshCookie(response: NextResponse, refreshToken: string) {
  response.cookies.set(REFRESH_COOKIE, refreshToken, refreshCookieOptions)
}

export async function setRefreshCookie(refreshToken: string) {
  const jar = await cookies()
  jar.set(REFRESH_COOKIE, refreshToken, refreshCookieOptions)
}

export async function readRefreshCookie(): Promise<string | null> {
  const jar = await cookies()
  return jar.get(REFRESH_COOKIE)?.value ?? null
}

export async function readSessionCookie(): Promise<SessionPayload | null> {
  const secret = getEnv().SESSION_SECRET
  if (!secret) return null
  const jar = await cookies()
  const raw = jar.get(COOKIE)?.value
  if (!raw) return null
  return verifySessionToken(raw, secret)
}