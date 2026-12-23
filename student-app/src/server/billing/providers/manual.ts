import { adminRest } from '../db'
import type { CheckoutSession, CreateCheckoutInput, OrderQuote, PaymentCapabilities, PaymentProvider } from '../types'

export const manualProvider: PaymentProvider = {
  code: 'manual',

  getCapabilities(): PaymentCapabilities {
    return { checkout: true, recurring: false, refunds: false, webhooks: false }
  },

  async createCheckout(
    input: CreateCheckoutInput & { quote: OrderQuote },
  ): Promise<CheckoutSession> {
    const settings = await adminRest<{ value: Record<string, unknown> }[]>(
      'pb_platform_settings?key=eq.payments&select=value&limit=1',
    ).catch(() => [] as { value: Record<string, unknown> }[])

    const value = settings[0]?.value ?? {}
    return {
      orderId: '',
      orderReference: '',
      planCode: input.planCode,
      amountPaisa: input.quote.amountPaisa,
      currency: 'PKR',
      renewalAmountPaisa: input.quote.renewalAmountPaisa,
      promotional: input.quote.promotional,
      promotionLabel: input.quote.promotional ? 'First month introductory pricing' : undefined,
      providerCode: 'manual',
      checkoutUrl: null,
      paymentInstructions: {
        merchantName: value.merchant_name ?? null,
        instructions: value.instructions ?? null,
        accountDetails: value.account_details ?? null,
        raastId: value.raast_id ?? null,
        qrImageUrl: value.qr_image_url ?? null,
      },
    }
  },
}