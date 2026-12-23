import { describe, expect, it } from 'vitest'
import { canUseMedAi, introPricePkr, isPaid } from './entitlements'

describe('entitlements', () => {
  it('demo is not paid', () => {
    expect(isPaid('demo', null)).toBe(false)
  })
  it('medai requires active expiry', () => {
    const future = new Date(Date.now() + 86400000).toISOString()
    expect(canUseMedAi('medai', future)).toBe(true)
    expect(canUseMedAi('standard', future)).toBe(false)
  })
  it('intro pricing', () => {
    expect(introPricePkr('standard', true)).toBe(1000)
    expect(introPricePkr('medai', true)).toBe(2500)
    expect(introPricePkr('standard', false)).toBe(null)
  })
})