# Implementation checklist

Phases from master prompt. Checked = implemented and smoke-tested in dev unless noted.

## Phase 0 — Discovery
- [x] Workspace + CSV preserved
- [x] Public pilot audit + design tokens
- [ ] Full authenticated pilot audit (blocked)

## Phase 1 — Foundation
- [x] Next.js 15 + TypeScript + pilot login/register
- [x] Design tokens (Emerald & Gold partial)
- [x] Engine ported + tests

## Phase 2 — Database & auth
- [x] Migrations + Supabase live
- [x] Register / sign-in / device sessions (migration **008** — apply on Supabase)
- [x] Multi-device sign-in + revoke APIs (`/api/auth/devices`, sign-out-all)
- [x] Colleges vs plans documented (`docs/product-colleges-and-plans.md`)
- [x] Forgot password API
- [ ] Selective RLS policies (deferred)
- [ ] Session refresh / device management UI in study settings

## Phase 3 — Question bank
- [x] Validate script + import script
- [x] Source / version tables
- [ ] 5,410 rows imported (run script)
- [ ] Editorial admin UI in app (offline tool remains)

## Phase 4 — Core study UX
- [x] Dashboard, create test, tutor, timed, results
- [x] Previous tests, performance metrics
- [ ] Full pilot visual parity

## Phase 5 — Advanced study
- [x] Planner + flashcards + notebook
- [ ] SM-2 spaced repetition
- [ ] Deep analytics / graphs

## Phase 6 — Commercial
- [x] Plans UI + billing API + AbhiPay stub
- [x] Manual pb_pay admin
- [ ] Live AbhiPay + webhooks

## Phase 7 — MedAI
- [x] API + side panel UI
- [ ] Production OpenAI budget dashboards

## Phase 8 — Community
- [x] Posts + replies + mod delete

## Phase 9 — Administration
- [x] Student list / suspend / pay (in study app)
- [ ] Dedicated admin portal + in-app question editor

## Phase 10 — QA
- [x] Vitest (5)
- [x] Playwright specs (2)
- [ ] Visual regression vs pilot
- [ ] Load tests

## Phase 11 — Release docs
- [x] Core docs + production-readiness
- [ ] Vercel deploy execution (owner authorized)