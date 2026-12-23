# Authentication

## Requirements

- Email + password via Supabase Auth; Student ID login resolves to account email
- Registration: full name, username, email, password, confirm password, college (DIMC/DMC), exam date
- No email confirmation in pilot phase (configurable later)
- Password recovery and change password
- **Multi-device:** phone and laptop may stay signed in; progress syncs via server `progress` + `rev` (relational cutover pending)

## Device session enforcement

1. Table `pb_device_sessions` (`db/migrations/008_device_sessions.sql`).
2. On sign-in, `pb_create_device_session` inserts a row; HTTP-only `pb_session` cookie carries signed `{ uid, sid, exp }`.
3. `/api/study` and admin routes validate `pb_validate_device_session(uid, sid)`.
4. Sign-out revokes current `sid`; `POST /api/auth/sign-out-all` revokes all devices for the user.
5. Admin suspend calls `pb_revoke_all_device_sessions`.
6. Legacy cookies without `sid` are rejected (users re-sign-in once after deploy).

`session_generation` on `pb_users` is incremented only on revoke-all, not on ordinary sign-in.

## APIs

| Route | Purpose |
|-------|---------|
| `POST /api/auth/sign-in` | Password grant + device session + cookie |
| `POST /api/auth/sign-out` | Revoke current device |
| `POST /api/auth/sign-out-all` | Revoke all devices (optional password re-check) |
| `GET /api/auth/devices` | List active device sessions |
| `DELETE /api/auth/devices` | Revoke another device or all |

## Not in scope for client

- Service role key
- Role or plan fields from untrusted form posts
- Payment amounts