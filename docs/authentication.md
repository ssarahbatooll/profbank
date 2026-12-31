# Authentication

## Requirements

- Email + password via Supabase Auth; Student ID login resolves to account email
- Public registration is closed. `POST /api/auth/sign-up` returns 403.
- Sign-in: email + password, and only for allowlisted emails. Default allowlist is the owner account, `arsalanrs005@gmail.com`, `arsalanr839@gmail.com`, and `va500ke@gmail.com`. Add later emails with `PRIVATE_ACCESS_EMAILS`.
- Admin portal: `arsalanrs005@gmail.com` and `ssarahbatooll@gmail.com` can open `/admin`. Other allowlisted accounts stay students.
- Password recovery and change password
- **Multiple signed-in screens:** phone, laptop, and extra browsers stay signed in together. A session ends only when that device signs out, or when all devices are signed out.
- Rolling long-lived `pb_session` + refresh token; access token refreshed via `GET /api/auth/session` while the device session remains unrevoked.

## Device session enforcement

1. Table `pb_device_sessions` (`008_device_sessions.sql`, durable multi-device policy in `018_multi_device_durable_sessions.sql`).
2. On sign-in, `pb_create_device_session` inserts a new row and leaves other signed-in screens active.
3. HTTP-only `pb_session` cookie carries signed `{ uid, sid, exp }` (not used for fingerprinting).
4. Protected APIs validate `sid`; revoked clients get `SESSION_REVOKED` (HTTP 409).
5. Sign-out revokes current `sid`; suspend revokes all.
6. Progress writes merge with the latest saved answers when two screens save at once.

## APIs

| Route | Purpose |
|-------|---------|
| `POST /api/auth/sign-in` | Password grant + device session + cookie |
| `POST /api/auth/change-password` | Signed-in allowlisted account changes its password |
| `POST /api/auth/forgot-password` | Sends a reset email only for allowlisted accounts |
| `POST /api/auth/reset-password` | Sets a new password from a recovery link |
| `POST /api/auth/sign-out` | Revoke current device (GET returns 405 — never prefetches logout) |
| `POST /api/auth/sign-out-all` | Revoke all devices (optional password re-check) |
| `GET /api/auth/devices` | List active device sessions |
| `DELETE /api/auth/devices` | Revoke another device or all |

## Not in scope for client

- Service role key
- Role or plan fields from untrusted form posts
- Payment amounts