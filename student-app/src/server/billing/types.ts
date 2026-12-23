export type PlanCode = 'standard' | 'medai'

export type SubscriptionStatus =
  | 'trial'
  | 'pending'
  | 'active'
  | 'past_due'
  | 'expired'
  | 'cancelled'
  | 'suspended'

export type NormalizedPaymentEventType =
  | 'payment_initiated'
  | 'payment_pending'
  | 'payment_succeeded'
  | 'payment_failed'
  | 'payment_expired'
  | 'payment_refunded'
  | 'refund_pending'
  | 'subscription_renewed'
  | 'subscription_cancelled'
  | 'payment_disputed'

export type PaymentCapabilities = {
  checkout: boolean
  recurring: boolean
  refunds: boolean
  webhooks: boolean
}

export type CreateCheckoutInput = {
  studentId: string
  planCode: PlanCode
  idempotencyKey: string
  paymentMethodCode?: string
}

export type CheckoutSession = {
  orderId: string
  orderReference: string
  planCode: PlanCode
  amountPaisa: number
  currency: 'PKR'
  renewalAmountPaisa: number | null
  promotional: boolean
  promotionLabel?: string
  providerCode: string
  checkoutUrl: string | null
  paymentInstructions?: Record<string, unknown>
  existingPending?: boolean
}

export type NormalizedPaymentEvent = {
  type: NormalizedPaymentEventType
  externalId: string
  orderId?: string
  amountPaisa?: number
  currency?: string
  raw: unknown
}

export interface PaymentProvider {
  readonly code: string
  getCapabilities(): PaymentCapabilities
  createCheckout(input: CreateCheckoutInput & { quote: OrderQuote }): Promise<CheckoutSession>
  getPaymentStatus?(externalId: string): Promise<NormalizedPaymentEvent | null>
  verifyNotification?(headers: Headers, body: string): Promise<boolean>
  normalizePaymentEvent?(payload: unknown): NormalizedPaymentEvent | null
  createRefund?(...args: unknown[]): Promise<unknown>
  createSubscription?(...args: unknown[]): Promise<unknown>
  cancelSubscription?(...args: unknown[]): Promise<unknown>
}

export type OrderQuote = {
  planCode: PlanCode
  amountPaisa: number
  listPricePaisa: number
  discountPaisa: number
  renewalAmountPaisa: number | null
  promotional: boolean
  promotionId: string | null
  promotionCode: string | null
  currency: 'PKR'
  checkoutAllowed: boolean
  blockReason?: string
}