# Known issues

## Blockers

| ID | Issue | Impact | Next step |
|----|--------|--------|-----------|
| B1 | No credentials for original pilot site | Cannot audit authenticated dashboard, quiz, MedAI, admin | Owner provides Student ID/password via secure channel |
| B2 | ~~Supabase schema~~ | **Applied** — tables + RLS on; service-role server access verified | — |
| B3 | AbhiPay merchant not onboarded | No live checkout | Adapter + sandbox + manual fallback only |

## Product / data

| ID | Issue | Notes |
|----|--------|-------|
| D1 | 5,410 vs 5,412 questions | ZIP/master CSV has 5,410 unique IDs; pilot claim 5,412 unreconciled without source access |
| D2 | Provisional ZIP UI diverges from pilot | Dark green header, Georgia fonts, email login — must not ship as-is |
| D3 | `pb_users.progress` JSON blob | Scales poorly; relational progress tables required (Phase 2+) |

## Technical debt

| ID | Issue | Notes |
|----|--------|-------|
| T1 | Duplicate legacy files at repo root (`Review.html`, `private/`) | Canonical copy under `editorial/` |
| T2 | `student-app` nested git from create-next-app | May merge into monorepo or remove nested `.git` |
| T3 | Node 20 runs legacy `web/`; `engines >=22` in web package | Align CI/runtime |

## Security (pre-production)

| ID | Issue | Notes |
|----|--------|-------|
| S1 | Service role used only server-side | Enforce in Next.js route handlers |
| S2 | Authenticated screenshots in `docs/reference-screenshots/` | Must stay out of static deploy |