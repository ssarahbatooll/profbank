# Google sign-in & LockinDoc account verification

## Supabase (you enabled Google)

1. **Authentication → URL configuration**
   - **Site URL**: your **production** URL (e.g. `https://your-app.vercel.app`) — **not** `localhost` if students use the live site.
   - **Redirect URLs** (add every environment you use):
     - `https://your-app-domain/auth/callback`
     - `http://localhost:3000/auth/callback`
     - `http://127.0.0.1:3000/auth/callback`
     - `http://localhost:3001/auth/callback` (if you use port 3001)

   If **Site URL** is `http://localhost:3000`, Google will always bring users back to **localhost**, even when you expect production.

2. **Google Cloud Console** → OAuth client → **Authorized redirect URIs** must include Supabase’s callback, e.g.  
   `https://<project-ref>.supabase.co/auth/v1/callback`  
   (from Supabase → Authentication → Providers → Google.)

3. **Authentication → Providers → Google** — Client ID & secret (done).

4. **Authentication → Email templates** (custom “Verify your LockinDoc account”):
   - Open **Confirm signup** (and optionally **Magic link**).
   - Change subject/body to LockinDoc wording, e.g. “Verify your LockinDoc account”.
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
| **Password register** | Confirmation email redirects to **`/verify-account`** (LockinDoc copy) when email confirmation is required |
| **Password sign-in** | Unchanged (Student ID or email) |

Google users do **not** need a separate Supabase verification email; Google has already verified the email.

## Troubleshooting: stuck on `localhost/?code=...` or login page after Google

| Symptom | Cause | Fix |
|---------|--------|-----|
| Browser shows `localhost:3000/?code=...` | You started Google from **local dev**, or Supabase **Site URL** is localhost | Open the **production** site → sign up with Google; set Supabase Site URL to production |
| Code on `/` but not signed in | OAuth landed on root (misconfigured redirect) | App middleware redirects `/?code=` → `/auth/callback` (deploy latest build) |
| Production still redirects to localhost | `NEXT_PUBLIC_APP_URL` missing on Vercel | Set env to `https://your-production-domain` and redeploy |

**Vercel:** Project → Settings → Environment Variables → `NEXT_PUBLIC_APP_URL` = production URL (Production environment).

## Staff

Existing `admin` / `superadmin` rows work with Google when the Google account email matches Supabase Auth.