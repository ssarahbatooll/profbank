import { describe, expect, it } from 'vitest'
import { isAdminEmail, isAllowedSignInEmail, isCommunityAdminEmail } from './private-access'

describe('private access', () => {
  it('allows the owner account', () => {
    expect(isAllowedSignInEmail('ssarahbatooll@gmail.com')).toBe(true)
    expect(isAllowedSignInEmail('SSArahbatooll@gmail.com')).toBe(true)
    expect(isAllowedSignInEmail('arsalanrs005@gmail.com')).toBe(true)
    expect(isAllowedSignInEmail('arsalanr839@gmail.com')).toBe(true)
    expect(isAllowedSignInEmail('va500ke@gmail.com')).toBe(true)
    expect(isAllowedSignInEmail('umsahahmedkirmani@gmail.com')).toBe(true)
    expect(isAllowedSignInEmail('syedatahiyashah@gmail.com')).toBe(true)
    expect(isAllowedSignInEmail('aniqamazhar1@gmail.com')).toBe(true)
    expect(isAllowedSignInEmail('taimoorfaheem@gmail.com')).toBe(true)
  })

  it('rejects other accounts', () => {
    expect(isAllowedSignInEmail('arshiyankaleem429@gmail.com')).toBe(false)
    expect(isAllowedSignInEmail('muhammadarshiyan429@gmail.com')).toBe(false)
    expect(isAllowedSignInEmail('someone@example.com')).toBe(false)
  })

  it('treats the admin emails as staff', () => {
    expect(isAdminEmail('arsalanrs005@gmail.com')).toBe(true)
    expect(isAdminEmail('ssarahbatooll@gmail.com')).toBe(true)
    expect(isAdminEmail('SSArahbatooll@gmail.com')).toBe(true)
    expect(isAdminEmail('arsalanr839@gmail.com')).toBe(false)
    expect(isAdminEmail('va500ke@gmail.com')).toBe(false)
  })

  it('treats Sarah as the community admin', () => {
    expect(isCommunityAdminEmail('ssarahbatooll@gmail.com')).toBe(true)
    expect(isCommunityAdminEmail('SSArahbatooll@gmail.com')).toBe(true)
    expect(isCommunityAdminEmail('arsalanrs005@gmail.com')).toBe(false)
    expect(isCommunityAdminEmail('taimoorfaheem@gmail.com')).toBe(false)
  })
})
