# LockinDoc performance and reliability overhaul — 24 December 2026

This report covers local staging at `http://127.0.0.1:3105` against the live Supabase project. It is not a Pakistan-hosted Vercel measurement, and it is not a production release claim.

Academic question content and `editorial/private/medbank_questions.csv` were not modified. No deployment or live charge was made.

## 1. Root-cause analysis

Measured before changes, one signed-in MedAI student, same host:

| Operation | Latency | Payload |
| --- | ---: | ---: |
| Session GET | 649 ms | — |
| Study load | 7,514 ms | 394,443 bytes, 5,085 catalog rows |
| Module open | 5,504 ms | 35,471 bytes, full progress + 908 IDs |
| Module goto | 2,953–3,949 ms | ~34 KB, full progress rewrite |
| Module skip | 3,167 ms | 35,470 bytes |

Each Supabase REST hop from this host was about 220–350 ms. The study path stacked those hops:

1. Cookie session check, then a second device-session check inside `runStudy`.
2. Optional Bearer `/auth/v1/user` lookup.
3. `pb_users` `select=*`, including the ~20 KB progress document.
4. Demo config and demo pool even for paid students.
5. `publishedCountsBySubject` scanning all 5,085 active rows (1,406 ms).
6. Module ID fetch.
7. Whole-progress `PATCH` on every open, goto, skip, and answer.
8. Full progress returned on every module response.

Next/Previous waited for that server round trip, so navigation could not feel native.

## 2. Before-and-after measurements

Environment: local Next.js staging, live Supabase, macOS host. Warm samples after cache fill.

| Operation | Before | After | Target |
| --- | ---: | ---: | --- |
| Study load | 7,514 ms | 2,251–2,391 ms | — |
| Warm module open p50 / p95 | 5,504 ms (single) | 793 / 882 ms (n=8) | p95 < 1 s |
| Server module goto p50 / p95 | ~3,000 ms | 741 / 906 ms (n=10) | — |
| Prefetched Next / Previous in browser | waited on server | 6 ms / 12 ms desktop; 10 ms mobile | p95 < 100 ms |
| Module answer | ~3,117–5,400 ms earlier reports; 1,572 ms first after-sample | 1,069 ms | p95 < 1 s where achievable; max 2 s |
| Bookmark feedback | waited on mutate | notice visible immediately | instantaneous |
| Unanswered question key leak | none observed | none | none |

Cold Next.js compile and first Supabase hop are separate from the warm numbers above. Vercel cold start and execution region were not measured because nothing was deployed.

Answer submission is under the 2 s acceptance ceiling on this path and just above the 1 s stretch target. Auth still costs about 200–300 ms per request because every study call checks the device session in Supabase.

## 3. Database query analysis

- `pb_users.progress` remains the source for tests, flags, notes, and planner data. Module open/goto/answer no longer rewrite that document.
- `pb_module_progress` is now the live module source of truth. Load merges those rows back into the client progress object.
- Paid module ID lists, catalog rows, published counts, and demo config are cached in process memory for 5 minutes. These caches hold shared metadata only.
- `pb_items_active_subject` already exists. Migration `017_module_item_index.sql` adds `(subject, id) WHERE active = true` and was not applied to the live project.
- Independent live counts after this work: 5,085 active items, 40 inactive items, 2 students, 3 module-progress rows.
- Admin dashboard UI totals were not re-checked in a staff session during this pass. The independent item counts match the previously recorded 5,085 / 40 bank.

## 4. Implemented optimizations

- Slim authenticated user select; one device-session check per study request.
- Paid study calls skip demo pool, demo config, and the published-count scan.
- Module responses omit the full progress document and catalog.
- Module answer/skip persist to `pb_module_progress` and fail the request if that write fails.
- Module open/goto persist position without rewriting `pb_users.progress`.
- Answer retries reuse `mutationId`; a repeated mutation returns the recorded attempt.
- Client question cache of 48 items, prefetch of about four ahead and one behind, AbortController on module switch.
- Next/Previous use the cache first, then persist position in the background.
- Optimistic bookmarks with rollback on failure.
- Navigation is no longer blocked while an answer is saving.
- Concurrent refresh tokens share one in-flight refresh.
- GET `/api/auth/sign-out` remains 405 and does not clear the session.
- MedAI monthly usage is no longer loaded on the study bootstrap path.
- Performance accuracy now counts module attempts, so the dashboard no longer shows a negative incorrect total after module-only practice.

## 5. Desktop and mobile browser regression

Signed-in practice student on staging:

- Desktop: dashboard, Medicine I open, Next, Previous, bookmark, answer review, Practice, Progress, Saved, Account, Community, Plans.
- Mobile 390×844: Practice hub, Medicine I review, Next. No horizontal overflow. Session remained signed in.
- Refresh kept the student signed in and restored Medicine I at 8 of 908 practiced.
- Plans still states that both monthly plans include the same published MCQs.

Visual identity, fonts, colours, and layout were left unchanged.

## 6. Session reliability

- Five concurrent `/api/auth/session` refreshes all returned 200.
- Study load after those refreshes returned 200.
- GET sign-out returned 405; the following session check returned 200.
- Browser refresh of `/study` stayed signed in.
- Transient refresh network errors still do not sign the student out.
- Same-device tabs no longer fail module navigation on a stale `rev`. Answer writes go to the per-student module row.
- A new sign-in still replaces the previous device session. This pass did not re-run a second physical device takeover.

## 7. Load testing

Authorized local staging only. Production was not load-tested.

| Concurrency | Result |
| --- | --- |
| 1 student | Warm module open p95 882 ms; answer 1,069 ms; 0 failures |
| 10 concurrent module opens | wall 1,752 ms; p50 1,312 ms; p95 1,751 ms; 0 failures |
| 50 / 100 / 250 / 500 | Not run. Those levels would hit the live Supabase project. |

Database CPU, connection, and I/O metrics were not available from this host.

## 8. Security verification

- Unanswered `questions` payloads contained no `answer` or explanation.
- Authoritative review appeared only after a successful `module_answer`.
- Service-role credentials remain in server modules only.
- Study requests still require the httpOnly LockinDoc session and an active device session.
- Shared caches store catalog, module IDs, published counts, and demo config only.
- Cross-user access was not re-probed with a second student in this pass; the study runner still scopes every query to the session user id.

## 9. Migration and rollback

`pb_module_progress` from migration 015 is already present on the live project and is now the module write path. Existing `progress.modules` JSON remains readable; load prefers the table when rows exist.

Proposed, not applied:

- Apply: `db/migrations/017_module_item_index.sql`
- Rollback: `db/migrations/017_module_item_index.rollback.sql`

If module writes must be reversed, restore the previous study runner so answers again `PATCH` `pb_users.progress`. Keep `pb_module_progress` rows; they are additive.

A later normalized `pb_question_progress` / immutable attempt table was not introduced. Compatibility with current student history is safer with the existing module table until a dedicated migration window.

## 10. Remaining bottlenecks and limitations

- First study load still downloads the 5,085-row catalog (~394 KB) and takes about 2.3 s.
- Every study call still pays a Supabase device-session lookup.
- Server goto remains about 740 ms; only the client cache makes Next/Previous instant.
- Answer ack is about 1.07 s on this path.
- In-memory metadata cache is per process and will not be shared across Vercel isolates.
- Vercel cold starts, Pakistan RTT, and 50–500 student load remain unmeasured.
- Migration 017 is prepared and unapplied.
- Full relational progress, including flags and custom tests, still uses the JSON document.
- This is not a production release. Hosted measurement and owner-authorized load testing are still required.
