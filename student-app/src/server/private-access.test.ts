import { describe, expect, it } from 'vitest'
import { isAllowedSignInEmail } from './private-access'

describe('private access', () => {
  it('allows the owner account', () => {
    expect(isAllowedSignInEmail('ssarahbatooll@gmail.com')).toBe(true)
    expect(isAllowedSignInEmail('SSArahbatooll@gmail.com')).toBe(true)
    expect(isAllowedSignInEmail('arsalanr839@gmail.com')).toBe(true)
    expect(isAllowedSignInEmail('va500ke@gmail.com')).toBe(true)
  })

  it('rejects other accounts', () => {
    expect(isAllowedSignInEmail('arshiyankaleem429@gmail.com')).toBe(false)
    expect(isAllowedSignInEmail('muhammadarshiyan429@gmail.com')).toBe(false)
    expect(isAllowedSignInEmail('someone@example.com')).toBe(false)
  })
})
