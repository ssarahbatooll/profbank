# Production billing checklist

1. Apply `db/migrations/010_billing_infrastructure.sql` to hosted Supabase (owner approval).
2. Set `STANDARD_RENEWAL` and `MEDAI_RENEWAL` in Vercel (whole PKR).
3. Configure `pb_platform_settings` key `payments` with merchant instructions (no secrets in git).
4. Insert regular prices in `pb_plan_prices` if not using env-only renewals.
5. Confirm `BILLING_MOCK_CHECKOUT` and `PAYMENT_SANDBOX` are **false** in production.
6. Train admins using `docs/billing-operator-guide.md`.
7. Run `npm test` and `npm run build:vercel` in `student-app/`.
8. Smoke-test manual checkout on mobile widths (320–414px) and desktop.
9. When selecting a gateway: implement adapter, register provider, enable webhook route, run sandbox E2E.
10. Do not deploy until migration + renewal prices + payment instructions are ready.