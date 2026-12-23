import type { PaymentProvider } from '../types'
import { manualProvider } from './manual'
import { mockProvider, mockProviderAllowed } from './mock'

const providers = new Map<string, PaymentProvider>([
  ['manual', manualProvider],
  ['mock', mockProvider],
])

export function getPaymentProvider(code: string): PaymentProvider | null {
  return providers.get(code) ?? null
}

export function resolveCheckoutProvider(requested?: string): PaymentProvider {
  if (requested === 'mock' && mockProviderAllowed()) return mockProvider
  if (requested && requested !== 'manual') {
    const p = providers.get(requested)
    if (p?.getCapabilities().checkout) return p
  }
  return manualProvider
}

export function listProviderCodes(): string[] {
  return [...providers.keys()]
}