# Google sign-in & Profbank account verification

## Supabase (you enabled Google)

1. **Authentication → URL configuration**
   - **Site URL**: `https://your-app-domain` (or `http://localhost:3001` locally)
   - **Redirect URLs** add:
     - `http://localhost:3001/auth/callback`
     - `https://your-app-domain/auth/callback`

2. **Authentication → Providers → Google** — Client ID & secret (done).

3. **Authentication → Email templates** (custom “Verify your Profbank account”):
   - Open **Confirm signup** (and optionally **Magic link**).
   - Change subject/body to Profbank wording, e.g. “Verify your Profbank account”.
   - Set confirm link target to use `{{ .ConfirmationURL }}` — the app passes `emailRedirectTo` → `/verify-account?status=verified` on password signup.

## App env

```bash
NEXT_PUBLIC_APP_URL=https://your-production-domain.com   # optional; used for OAuth redirects
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
SESSION_SECRET=
```

## Database

Apply **`db/migrations/011_oauth_profiles.sql`** so Google-first users can finish profile at `/complete-profile` (`profile_complete` flag).

## Flow

| Path | Behavior |
|------|----------|
| **Google** | `/api/auth/google` → Supabase → `/auth/callback` → `/auth/complete` → study or `/complete-profile` |
| **Password register** | Confirmation email redirects to **`/verify-account`** (Profbank copy) when email confirmation is required |
| **Password sign-in** | Unchanged (Student ID or email) |

Google users do **not** need a separate Supabase verification email; Google has already verified the email.

## Staff

Existing `admin` / `superadmin` rows work with Google when the Google account email matches Supabase Auth.