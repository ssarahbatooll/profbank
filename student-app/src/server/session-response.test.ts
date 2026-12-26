import { describe, expect, it } from 'vitest'
import { jsonSessionDenied } from './session-response'

describe('session responses', () => {
  it('asks the student to retry when the session store is briefly unavailable', async () => {
    const response = jsonSessionDenied({
      ok: false,
      code: 'SESSION_UNAVAILABLE',
      message: 'Connection problem. Try again in a moment.',
    })
    expect(response.status).toBe(503)
    await expect(response.json()).resolves.toMatchObject({ code: 'SERVICE_UNAVAILABLE' })
  })

  it('keeps an explicit device sign-out as a session error', async () => {
    const response = jsonSessionDenied({
      ok: false,
      code: 'SESSION_REVOKED',
      message: 'This device was signed out. Sign in again to continue.',
    })
    expect(response.status).toBe(409)
    await expect(response.json()).resolves.toMatchObject({ code: 'SESSION_REVOKED' })
  })
})
