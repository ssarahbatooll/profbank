import { describe, expect, it, vi } from 'vitest'
import { formatPkr, paisaToPkr, pkrToPaisa } from './money'
import { getPaymentProvider, resolveCheckoutProvider } from './providers/registry'
import { mockProviderAllowed } from './providers/mock'

describe('billing money', () => {
  it('converts PKR to paisa', () => {
    expect(pkrToPaisa(1000)).toBe(100_000)
    expect(pkrToPaisa(2500)).toBe(250_000)
    expect(paisaToPkr(100_000)).toBe(1000)
  })

  it('formats PKR labels', () => {
    expect(formatPkr(250_000)).toContain('2,500')
  })
})

describe('payment providers', () => {
  it('defaults to manual provider', () => {
    const p = resolveCheckoutProvider()
    expect(p.code).toBe('manual')
    expect(p.getCapabilities().checkout).toBe(true)
  })

  it('does not expose template as registered checkout', () => {
    expect(getPaymentProvider('gateway_template')).toBeNull()
  })

  it('mock provider gated by env', () => {
    const prior = process.env.BILLING_MOCK_CHECKOUT
    process.env.BILLING_MOCK_CHECKOUT = 'false'
    vi.stubEnv('NODE_ENV', 'production')
    expect(mockProviderAllowed()).toBe(false)
    process.env.BILLING_MOCK_CHECKOUT = prior
    vi.unstubAllEnvs()
  })
})