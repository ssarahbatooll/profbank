# Colleges and subscription plans

Two independent concepts:

| Concept | Values | Purpose |
|---------|--------|---------|
| **College** | DIMC, DMC | Student profile metadata at registration. Not a billing tier. |
| **Subscription** | `demo`, `standard` (LockinDoc), `medai` (LockinDoc + MedAI) | Access and pricing. |

## Paid plans

| Plan | Intro first month | MCQ access |
|------|-------------------|------------|
| **LockinDoc** (`standard`) | PKR 1,000 | All **published** MCQs (every subject / question bank) |
| **LockinDoc + MedAI** (`medai`) | PKR 2,500 | Same MCQ access + MedAI entitlements |

Students from **either college** may purchase **either** plan.

Renewal amounts are environment-driven (`STANDARD_RENEWAL`, `MEDAI_RENEWAL`) and shown before checkout goes live.

## Demo (unpaid registered)

- 35 MCQ demo pool + 5 lifetime MedAI credits (server-tracked `demo_medai_used`).
- Guest: 3 MCQs without an account.

## Code references

- College: `register` / `pb_users.college`
- Plan: `pb_users.plan`, `expires`, `resolveEntitlements`, pricing UI (`standard` / `medai` tiers)