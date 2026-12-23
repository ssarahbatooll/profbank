# AbhiPay setup

**Status:** Adapter stub only. No merchant account provisioned.

## Official references

- [AbhiPay](https://abhi.com.pk/abhi-pay/)
- [Merchant docs](https://docs.abhipay.com.pk/)

## Environment (when available)

```env
ABHIPAY_MERCHANT_ID=
ABHIPAY_SECRET_KEY=
ABHIPAY_WEBHOOK_SECRET=
STANDARD_INTRO_URL=
MEDAI_INTRO_URL=
STANDARD_RENEWAL=
MEDAI_RENEWAL=
STANDARD_RENEWAL_URL=
MEDAI_RENEWAL_URL=
PAYMENT_SANDBOX=true
```

## Flow

1. Server creates `payment_orders` row (future table) with PKR amount from `resolveCheckoutAmountPkr`.
2. Student redirected to hosted checkout URL when merchant returns one.
3. Webhook verifies signature → idempotent entitlement activation.
4. Until then: **manual receipt** reconciliation via `pb_pay` RPC (superadmin).

See `docs/payment-reconciliation.md` (TODO).