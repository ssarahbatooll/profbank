# Billing implementation plan (repository audit)

## Reused (do not replace)

| Area | Existing |
|------|----------|
| Auth | Supabase Auth + `pb_session` device sessions (`008`) |
| Roles | `pb_users.role`, admin permissions (`permissions.ts`) |
| Paid access (legacy) | `pb_users.plan`, `pb_users.expires`, `lib/entitlements.ts` |
| Orders | `pb_payment_orders` (`004`) |
| Receipts | `pb_payments` + `pb_pay()` RPC (`001`) |
| Admin verify | `verifyPaymentOrder` in `actions.ts` |
| Demo | `005_demo_entitlements`, `demo-entitlements.ts`, platform `demo` settings |
| MedAI budget | `pb_usage`, `pb_reserve`, study AI path |
| Pricing UI | `StudyTools` Subscription, `/pricing`, env `STANDARD_RENEWAL` / `MEDAI_RENEWAL` |
| Intro amounts | Env + `platform_settings.pricing` seed in `004` |

## New (gateway-independent)

- Migration `010_billing_infrastructure.sql`
- `student-app/src/server/billing/*` (providers, orchestrator, pricing, subscriptions)
- APIs: `/api/billing/*`, `/api/payments/webhooks/[provider]`
- Student `/account/billing` + admin billing extensions
- Tests + `docs/billing-architecture.md`, `docs/billing-operator-guide.md`

## Compatibility strategy

1. **Activation** still updates `pb_users.plan` + `pb_users.expires` (study API unchanged).
2. **Canonical** subscription state lives in `pb_subscriptions` + events.
3. **`pb_pay`** remains for emergency SQL; TypeScript path preferred for new verifies.
4. **AbhiPay** adapter becomes one optional provider behind registry (not required at runtime).
5. **Money** stored in **paisa** on new columns; legacy PKR ints kept during transition.

## Gateway connection (later)

1. Implement `PaymentProvider` adapter from `providers/template.ts`.
2. Register in `providers/registry.ts`.
3. Set env + `pb_payment_providers` row to `active`.
4. Enable webhook route — no billing rewrite.