import { describe, expect, it } from 'vitest'
import { isSameOriginMutation } from '@/server/same-origin-request'

describe('isSameOriginMutation', () => {
  it('allows same origin', () => {
    const req = new Request('https://app.test/api/auth/sign-out', {
      method: 'POST',
      headers: { origin: 'https://app.test' },
    })
    expect(isSameOriginMutation(req)).toBe(true)
  })

  it('rejects cross-site origin', () => {
    const req = new Request('https://app.test/api/auth/sign-out', {
      method: 'POST',
      headers: { origin: 'https://evil.test' },
    })
    expect(isSameOriginMutation(req)).toBe(false)
  })
})