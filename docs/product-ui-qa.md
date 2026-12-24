# LockinDoc UI verification

The Next.js student application is in `student-app/`. The original ivory/emerald palette, emblem, Playfair Display, and DM Sans remain the brand source. The offline editorial tools and legacy `web/` demo are separate.

## Run locally

With Node 22 or later:

```sh
cd student-app
npm ci
npx playwright install chromium
npm test
npm run test:e2e:isolated
npm run build:vercel
```

The isolated browser run starts a local Next.js server and a synthetic Supabase HTTP fixture. It does not use a hosted database, call live MedAI, or verify a live payment. Staff browser tests exercise the real app sign-in, session middleware, admin rendering, and permission checks against that fixture. Signed-in student interaction tests intercept study responses in Chromium with the real study engine and synthetic questions. Guest practice exercises the real study route, local persistence, and upgrade navigation. Playwright writes screenshots to `student-app/.playwright-output/`.

The responsive suite covers 320, 360, 375, 390, 412, 430, 768, 1024, 1280, 1366, 1440, and 1920 CSS pixels. It includes a mobile landscape viewport, an interrupted answer submission, an initial load failure, long names and explanations, expired access, exhausted demo MedAI, and reduced motion.

## Interpreting study metrics

- Accuracy uses submitted answers, including repeated attempts; coverage counts unique answered questions in the currently available bank.
- Activity dates use Asia/Karachi. Legacy answers without timestamps are included in lifetime metrics but are not assigned an invented activity date. Answering time is an estimate that caps gaps between submitted answers.
- Score celebrations require at least ten questions and a fully answered test. Improvement needs another substantive unseen round with the same mode, size, subject, and topic set. The comparisons do not infer question difficulty.
- MedAI still uses the existing non-streaming endpoint. The interface renders the response after it returns. Demo allowance is updated from the server.

Hosted Supabase migration/RLS verification, merchant settlement, live model calls, and physical-device Safari/keyboard testing require separate environments. The isolated browser fixture is not a substitute for those checks.
