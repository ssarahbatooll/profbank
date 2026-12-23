# Administrator guide (Sarah)

## Sign in

Use your **username** as Student ID on the login screen. An admin must set your role in the database after your account is created (see `docs/supabase-setup.md`).

## Student management

Open **Admin** in the study app (visible when your role is `admin` or `superadmin`):

- Browse students (paginate with Previous / Next)
- **Suspend** / **Enable** students (students only)

## Payments (superadmin)

Arsalan can open a student row and submit:

- Merchant transaction ID
- Amount in PKR (must match intro or renewal rules)
- Plan: standard or medai

This runs the verified manual `pb_pay` flow until AbhiPay automation is live.

## Academic content

Until the in-app question editor ships:

1. Use **`editorial/Review.html`** on a trusted computer
2. Export edits JSON; obtain signed approvals JSON
3. Run `db/prepare.py` and `db/import.sql` (developer-assisted)
4. Activate only approved item IDs in the database

Do not publish unreviewed OCR content to students.