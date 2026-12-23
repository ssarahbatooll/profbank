/**
 * Template for a future gateway adapter (AbhiPay, PayFast, Safepay, etc.).
 *
 * 1. Implement PaymentProvider in a new file, e.g. `safepay.ts`.
 * 2. Register in `registry.ts`.
 * 3. Add row in `pb_payment_providers` via admin migration or portal.
 * 4. Implement `verifyNotification` using the provider's official signing docs.
 * 5. Map provider payloads in `normalizePaymentEvent`.
 *
 * Do not ship adapters until merchant credentials and webhook secrets are configured.
 */

import type { PaymentProvider } from '../types'

export const gatewayAdapterTemplate: PaymentProvider = {
  code: 'gateway_template',

  getCapabilities() {
    return { checkout: false, recurring: false, refunds: false, webhooks: false }
  },

  async createCheckout() {
    throw new Error('Gateway adapter not connected')
  },
}