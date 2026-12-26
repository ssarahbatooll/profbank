import { describe, expect, it } from 'vitest'
import { canUseMedAi, introPricePkr, isPaid } from './entitlements'

describe('entitlements', () => {
  it('signed-in study access does not depend on a paid plan', () => {
    expect(isPaid('demo', null)).toBe(true)
    expect(canUseMedAi('demo', null)).toBe(true)
    expect(canUseMedAi('medai', null)).toBe(true)
    expect(canUseMedAi('standard', null)).toBe(false)
  })
  it('does not quote commercial prices', () => {
    expect(introPricePkr('standard', true)).toBe(null)
    expect(introPricePkr('medai', true)).toBe(null)
  })
})
