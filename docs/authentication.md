# Authentication (implementation plan)

## Requirements

- Email + password via Supabase Auth (Student ID login maps to username or alternate sign-in identifier — confirm with owner against pilot behavior)
- Registration: full name, username, email, password, confirm password, college (DIMC/DMC), exam date
- No email confirmation in pilot phase (configurable later)
- Password recovery and change password
- **Single active session:** only one browser/device valid at a time (see `DECISIONS.md`)

## Single-session enforcement

1. Column `session_generation bigint not null default 1` on profile table.
2. On successful sign-in, server RPC atomically increments `session_generation`.
3. Issue HTTP-only cookie `pb_session` containing signed `{ userId, generation }`.
4. Route handlers reject requests when cookie generation ≠ database generation (`409 SESSION_SUPERSEDED`).
5. Client shows: “You were signed in on another device. Please sign in again.”

Supabase refresh tokens on other devices become invalid when those clients refresh; API layer still checks generation on every mutation.

## Not in scope for client

- Service role key
- Role or plan fields from form posts
- Payment amounts