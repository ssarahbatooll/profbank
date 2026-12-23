# Architecture

## Repositories

| Path | Role |
|------|------|
| `student-app/` | Production Next.js 15 (App Router, TypeScript) |
| `web/` | Legacy vanilla demo + Vercel-compatible handler (retained) |
| `editorial/` | Offline review; **private** master CSV |
| `db/` | Migrations, import scripts, publish pipeline |

## Runtime

```mermaid
flowchart LR
  browser[Browser]
  next[Next.js student-app]
  sb[(Supabase Postgres + Auth)]
  openai[OpenAI Responses API]

  browser --> next
  next -->|service role REST| sb
  next -->|MedAI only| openai
```

- **No** service role or OpenAI key in the browser.
- **Multi-device sessions:** `pb_session` cookie (`uid` + device `sid`) + `pb_device_sessions`; progress conflicts via `rev`.
- **RLS:** enabled; server uses service role until selective client policies exist.

## Study API

`POST /api/study` — body `{ op, guest?, progress?, rev? }` mirrors legacy `web/api/study.js` with TypeScript `runStudy()`.

## Data paths

1. **Master CSV** → `import_source_csv.py` → `pb_source_records` (immutable archive).
2. **Editorial approvals** → `db/prepare.py` → `pb_items` inactive rows.
3. **Publish** → owner SQL / admin UI sets `active=true`.

## Deployment target

Vercel project root = `student-app` (when cut over from `web/`).