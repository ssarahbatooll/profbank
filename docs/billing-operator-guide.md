# Billing operator guide (non-developer)

## Verify a manual payment

1. Open **Admin → Payments**.
2. Find the order under **Pending verification**.
3. Independently confirm funds in your bank or wallet (match student, amount, and reference).
4. Enter the **settled transaction reference** and exact **PKR amount**.
5. Add a short **reason** (for audit).
6. Click **Verify & activate**. The student receives an in-app notification when successful.
7. Use **Reject submission** if the payment cannot be confirmed (reason is required).

Screenshots or student-entered references alone never activate access.

## Change regular prices

1. Set `STANDARD_RENEWAL` and `MEDAI_RENEWAL` in Vercel (whole PKR).
2. Optionally add rows in `pb_plan_prices` after migration 010.
3. Introductory first-month prices are managed via `pb_promotions` (default Rs. 1,000 / Rs. 2,500).

Until regular renewal prices are configured, returning subscribers cannot checkout automatically—the admin pricing screen should show a warning.

## Payment instructions for students

Store merchant details in `pb_platform_settings` key `payments` (JSON):

- `merchant_name`
- `instructions`
- `account_details`
- `raast_id`
- `qr_image_url`

Never commit personal bank details in source code.

## Revenue

**Admin → Billing overview** shows verified receipt totals only.

## Renewals

Students renew via **Billing → Checkout** until automatic card renewal is enabled with a connected gateway.

## MedAI limits

Configure in **Admin → MedAI** (`pb_platform_settings.medai`). Standard plan never receives paid question MedAI.