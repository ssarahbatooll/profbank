# Production readiness — 24 December 2026

Recommendation: **GO** for the Dublin production promotion that the owner requested after preview smoke tests.

The Dublin Supabase Free project was left in place. Academic question content, keys, explanations, the master CSV, payment configuration, and registration settings were not changed. Public registration was not opened and commercial sales were not started.

Vercel is signed in as `ssarahbatooll-2900` on the **ProfBank Hobby** team. The successful Dublin preview `dpl_AZ1VCehgHD5Jqw4S1oxgHhswAYsS` (`https://profbank-mlaf-nw5wphwif-prof-bank.vercel.app`) was promoted. Vercel created production deployment `dpl_2M25JkKcDkQgzNhvFxS24gMjyySx` from that preview (`originalDeploymentId` matches). The failed Dublin preview `dpl_GU7dVYZK42PXmLi89cBkcCTNfi1a` was not promoted.

Production: `https://profbank-mlaf.vercel.app`  
Functions: `sin1::dub1`  
Rollback remains available: previous production `dpl_6FaQGyMVVNAzJg5kkkw1WxmsCVWE` (`https://profbank-mlaf-ff7cwv3ln-prof-bank.vercel.app`) is still Ready.

## Hosted production, measured from Karachi

Request path: Singapore edge `sin1` → Dublin function `dub1` → Dublin Postgres.

| Operation | Result |
| --- | --- |
| Function region | `sin1::dub1` |
| Unauthenticated session p50 / p95 | 311 ms / 695 ms |
| Sign-in | 513 ms |
| First signed-in load | 404 ms, 49,324 bytes, 0 catalog rows, `catalogCount` 5,085 |
| Warm load p50 / p95 | 590 ms / 819 ms |
| Warm load Server-Timing | auth 20–36 ms, study 39–66 ms |
| Module open p50 / p95 | 396 ms / 693 ms |
| Module goto p50 / p95 | 434 ms / 738 ms |
| Module answer | 478 ms, review returned |

## Smoke results

Preview and production both passed:

- Desktop and mobile practice
- Module switching
- Custom tests
- Answer persistence
- Bookmarks
- Revision
- Session persistence
- One-device enforcement
- Paid subscription entitlements (`medai`, full bank, MedAI enabled)
- Admin access, including unauthenticated rejection and superadmin dashboard

There is currently no unpaid demo student on the live project, so demo-limit entitlements were not exercised against a live unpaid account. The bank remains 5,085 published and 40 unpublished.

## Remaining limitations

- Hobby CPU is 4 hours/month. Free Supabase egress is 5 GB/month.
- 50–500 distinct students were not load-tested.
- `vercel curl` previously added a Deployment Protection bypass secret to `profbank-mlaf`. Revoke it in Project Settings → Deployment Protection if it should not remain.
- The Vercel account does not have 2FA enabled.
