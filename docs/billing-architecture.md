# Billing architecture

## Principles

- All charges and entitlements are decided **server-side** (never trust the browser).
- **Gateway-independent** `PaymentProvider` adapters behind `student-app/src/server/billing/`.
- **Manual payments** are first-class until a card/wallet gateway is connected.
- **Money** on new tables is stored in **paisa** (integer). Legacy `pb_payments.amount` remains whole PKR.
- Study access continues to use `pb_users.plan` + `pb_users.expires`, synchronized on activation.

## Layers

| Layer | Location |
|-------|----------|
| Provider interface | `server/billing/types.ts` |
| Registry | `server/billing/providers/registry.ts` |
| Manual + mock providers | `providers/manual.ts`, `providers/mock.ts` |
| Orchestration | `server/billing/orchestrator.ts` |
| Pricing / promos | `server/billing/pricing.ts` |
| Student summary | `server/billing/summary.ts` |
| Webhooks | `app/api/payments/webhooks/[provider]/route.ts` |
| Student APIs | `app/api/billing/*` |

## Database (migration `010_billing_infrastructure.sql`)

Core entities: `pb_subscription_plans`, `pb_plan_prices`, `pb_promotions`, `pb_promotion_redemptions`, `pb_subscriptions`, `pb_subscription_events`, extended `pb_payment_orders`, `pb_manual_payment_submissions`, `pb_payment_providers`, `pb_payment_methods`, `pb_payment_webhook_events`, `pb_invoices`, `pb_refunds`, `pb_billing_notifications`.

Activation RPC: `pb_billing_activate_paid_period` (fallback to legacy `pb_pay` if migration not applied).

## Adding a gateway

1. Copy `server/billing/providers/template.ts`.
2. Implement `verifyNotification` per official docs.
3. Implement `normalizePaymentEvent` and optional `createCheckout`.
4. Register in `registry.ts`.
5. Insert production row in `pb_payment_providers`.
6. Configure secrets in Vercel env only.

## Environment

See `student-app/.env.example` — `STANDARD_RENEWAL`, `MEDAI_RENEWAL`, `BILLING_MOCK_CHECKOUT`, `PAYMENT_SANDBOX`.

Regular renewal prices must be set before non-promotional checkout is allowed.