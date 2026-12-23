import type { CheckoutSession, CreateCheckoutInput, OrderQuote, PaymentCapabilities, PaymentProvider } from '../types'

/** Development-only — never enabled in production. */
export const mockProvider: PaymentProvider = {
  code: 'mock',

  getCapabilities(): PaymentCapabilities {
    return { checkout: true, recurring: false, refunds: false, webhooks: true }
  },

  async createCheckout(
    input: CreateCheckoutInput & { quote: OrderQuote },
  ): Promise<CheckoutSession> {
    return {
      orderId: '',
      orderReference: '',
      planCode: input.planCode,
      amountPaisa: input.quote.amountPaisa,
      currency: 'PKR',
      renewalAmountPaisa: input.quote.renewalAmountPaisa,
      promotional: input.quote.promotional,
      providerCode: 'mock',
      checkoutUrl: null,
      paymentInstructions: {
        note: 'Mock provider — no funds move. Use manual verification or mock webhook in development.',
      },
    }
  },
}

export function mockProviderAllowed(): boolean {
  if (process.env.NODE_ENV === 'production' && process.env.BILLING_ALLOW_MOCK !== 'true') {
    return false
  }
  return process.env.BILLING_MOCK_CHECKOUT === 'true' || process.env.PAYMENT_SANDBOX === 'true'
}