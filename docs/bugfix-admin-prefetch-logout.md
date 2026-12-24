# P0 fix: Admin logout on sidebar navigation (2026-12-24)

## Root cause

`AdminShell` rendered **Sign out** as:

```tsx
<Link href="/api/auth/sign-out?next=/">
```

`GET /api/auth/sign-out` **revoked the device session** and cleared cookies.

Next.js **prefetches** `<Link>` targets in the viewport. The sign-out link sits in the persistent admin sidebar, so prefetch could fire a destructive GET while the user clicked normal nav items — appearing as “logout on sidebar click.”

## Fix

1. Replaced sign-out and study-view entry with **buttons** that `POST` only on click (`AdminSessionActions.tsx`).
2. `GET /api/auth/sign-out` → **405** (no session mutation).
3. `POST /api/auth/sign-out` requires **same-origin** (`isSameOriginMutation`).
4. `GET /api/admin/study-view` → **405**; toggling student view is **POST** only (same prefetch class of bug).

## Regression tests

`e2e/admin-no-prefetch-logout.spec.ts` — admin + superadmin, desktop + mobile, monitors for GETs to sign-out/study-view during navigation; verifies GET sign-out does not end session.

Run:

```bash
cd student-app
npm run build
PB_E2E_ISOLATED=1 npx playwright test e2e/admin-no-prefetch-logout.spec.ts
```