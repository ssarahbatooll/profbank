# MedAI architecture

Question-scoped tutor for final-year MBBS prep.

## API

- **`POST /api/medai/chat`** — primary entry (cookie session required)
  - Body: `{ questionId, text, mode?, history? }`
  - Modes: `explain_question`, `explain_options`, `simplify`, `deep_understanding`, `clinical_reasoning`, `compare_conditions`, `high_yield`, `flashcard`, `viva`, `test_understanding`, `follow_up`
- Legacy: `POST /api/study` `{ op: 'ai', id, text }` delegates to the same engine.

## Layers

| Layer | Location |
|-------|----------|
| Teaching instructions (versioned) | `src/server/medai/instructions.ts` |
| Tutoring modes | `src/server/medai/modes.ts` |
| Question context (DB-backed) | `src/server/medai/context.ts` |
| Entitlements & usage | `src/server/medai/entitlements.ts`, `demo-entitlements.ts` |
| OpenAI Responses call | `src/server/medai/run.ts` |

Context includes stem, options, reviewed explanation, examples, and the student’s pick when known. Timed in-progress items hide the key until answered.

## Entitlements

| Tier | MCQ bank | MedAI |
|------|----------|-------|
| Free demo | 15/module | 3 lifetime |
| Standard (paid) | Full | None |
| + MedAI (paid) | Full | 300 / 30 days, 50 / day |

Enforced server-side before `pb_reserve`.

## Cost control

- `pb_reserve` — global micro-USD budget + per-user monthly/daily counts (`013_medai_limits.sql`)
- Usage reconciled from OpenAI token counts (Luna list rates in code)
- Admin emergency pause: `pb_platform_settings.medai.paused`

## UI

`MedAIDialog` — right drawer (desktop), full-height sheet (mobile), quick mode chips, follow-up chat.

No API key in the browser.