/**
 * AbhiPay adapter skeleton — wire merchant credentials when onboarding completes.
 * @see docs/abhipay-setup.md
 */

export type PaymentTier = 'standard' | 'medai'

export type CreateOrderInput = {
  studentId: string
  tier: PaymentTier
  amountPkr: number
  firstMonth: boolean
}

export type PaymentOrder = {
  orderId: string
  status: 'pending'
  checkoutUrl: string | null
  sandbox: boolean
}

export function abhipayConfigured(): boolean {
  return Boolean(process.env.ABHIPAY_MERCHANT_ID && process.env.ABHIPAY_SECRET_KEY)
}

/** Server-side price — never trust client amounts. */
export function resolveCheckoutAmountPkr(
  tier: PaymentTier,
  hasPriorPayment: boolean,
  renewalStandard: number | null,
  renewalMedai: number | null,
): number | null {
  if (!hasPriorPayment) return tier === 'standard' ? 1000 : 2500
  const renewal = tier === 'standard' ? renewalStandard : renewalMedai
  return renewal && renewal > 0 ? renewal : null
}

export async function createPaymentOrder(input: CreateOrderInput): Promise<PaymentOrder> {
  if (process.env.PAYMENT_SANDBOX === 'true' || !abhipayConfigured()) {
    return {
      orderId: `sandbox-${input.studentId.slice(0, 8)}-${Date.now()}`,
      status: 'pending',
      checkoutUrl: null,
      sandbox: true,
    }
  }
  throw new Error('Live AbhiPay checkout not enabled — complete merchant onboarding first.')
}