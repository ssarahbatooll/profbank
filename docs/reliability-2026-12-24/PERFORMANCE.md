# Measured study latency — local staging, 24 December 2026

Environment: local Next.js staging server, one signed-in MedAI student, live Supabase project, macOS host. This is not a Pakistan hosted load test.

`Server-Timing` was added to `/api/study`. Module ID lists are cached for 30 seconds. Module responses now fetch the current question and the next question only.

## Samples

| Operation | n | p50 | p95 | p99 | Target |
| --- | ---: | ---: | ---: | ---: | --- |
| Module open | 5 | 2,966 ms | 3,572 ms | 3,572 ms | warm navigation p95 < 1 s |
| Module goto | 5 | 3,060 ms | 3,147 ms | 3,147 ms | warm navigation p95 < 1 s |
| Module skip / answer ack | 3 | 2,908 ms | 3,117 ms | 3,117 ms | answer ack p95 < 2 s |
| Initial study load | 1 | 4,231 ms | — | — | — |

Failures in these samples: 0.

## Reading

The hosted targets are not met on this local path. Each action still authenticates, checks the single-device session, reads progress, and writes the whole progress document. Further work should split auth, entitlement, database, and serialization timings under concurrent load before any production performance claim.

Optimistic UI may show Saving. Official answers still appear only after the server confirms the save.
