# Admin daily operating guide

The superadmin emails are `arsalanrs005@gmail.com` and `ssarahbatooll@gmail.com`.

## Sign in

1. Open `/admin/login`.
2. Enter the admin email or **Student ID** (username) and password.
3. You are taken to the **admin dashboard**.

## What you can do without a developer

- **Students** — search, open profiles, suspend/reactivate, extend access (with a reason).
- **Question bank** — browse published `pb_items`, open a question, read stem and explanation.
- **Reported questions** — review the queue (after students submit reports).
- **Subscriptions** — see who is active or expired; extend from a student profile.
- **Payments** — view verified receipts and pending orders (superadmin verifies new payments).
- **Discussions** — read posts (same moderation as study app Admin tab).
- **Announcements / support** — lists populate as you use the new tables.

## What stays with Arsalan (superadmin)

- Pricing and renewal PKR configuration
- Manual payment verification against AbhiPay
- MedAI pause / budget settings
- Creating or removing administrators
- Audit log and system health

## Offline question editing

Until the in-app editor is complete, continue using **`editorial/Review.html`** on the master CSV workflow. The file `editorial/private/medbank_questions.csv` must never be edited in the app.

## Need help?

Use **Support** in the admin sidebar for internal tickets, or note the student username and issue in **Admin notes** (student profile — coming in next iteration).