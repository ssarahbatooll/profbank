# Authentication

## Requirements

- Email + password via Supabase Auth; Student ID login resolves to account email
- Public registration is closed. `POST /api/auth/sign-up` returns 403.
- Sign-in: email + password, and only for allowlisted emails. Default allowlist is the owner account and `arsalanr839@gmail.com`. Add later emails with `PRIVATE_ACCESS_EMAILS`.
- Password recovery and change password
- **Single active device:** signing in on a new browser/device revokes the previous session. Multiple tabs in the same browser share one cookie.
- Rolling **90-day** `pb_session` + refresh token; access token refreshed via `GET /api/auth/session` while device session remains active.

## Device session enforcement

1. Table `pb_device_sessions` (`008_device_sessions.sql`, policy in `014_single_active_device.sql`).
2. On sign-in, `pb_create_device_session` **revokes other active sessions** (advisory lock), then inserts the new row.
3. HTTP-only `pb_session` cookie carries signed `{ uid, sid, exp }` (not used for fingerprinting).
4. Protected APIs validate `sid`; revoked clients get `SESSION_REVOKED` (HTTP 409).
5. Sign-out revokes current `sid`; suspend revokes all.

## APIs

| Route | Purpose |
|-------|---------|
| `POST /api/auth/sign-in` | Password grant + device session + cookie |
| `POST /api/auth/sign-out` | Revoke current device (GET returns 405 — never prefetches logout) |
| `POST /api/auth/sign-out-all` | Revoke all devices (optional password re-check) |
| `GET /api/auth/devices` | List active device sessions |
| `DELETE /api/auth/devices` | Revoke another device or all |

## Not in scope for client

- Service role key
- Role or plan fields from untrusted form posts
- Payment amounts