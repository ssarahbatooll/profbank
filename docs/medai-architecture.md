# MedAI architecture

Question-scoped tutor via `POST /api/study` `{ op: 'ai', id, text }`.

- Model: `OPENAI_MODEL` (default `gpt-6-luna`)
- Entitlement: `plan === 'medai'` and active subscription
- Budget: `pb_reserve` RPC + shared platform micro-USD cap
- UI: `MedAIDialog` side panel / mobile sheet in study app

No API key in browser. No full bank in prompts.