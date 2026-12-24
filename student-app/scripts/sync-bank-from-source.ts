/**
 * Publish pb_source_records → pb_items for the study bank (idempotent).
 * Does not read or modify editorial/private/medbank_questions.csv.
 */
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseSourceRecord, type SourceParseIssue } from '../src/lib/source-parse'

function loadEnvLocal() {
  const p = resolve(process.cwd(), '.env.local')
  if (!existsSync(p)) return
  for (const line of readFileSync(p, 'utf8').split('\n')) {
    const t = line.trim()
    if (!t || t.startsWith('#')) continue
    const i = t.indexOf('=')
    if (i < 0) continue
    const key = t.slice(0, i).trim()
    let val = t.slice(i + 1).trim()
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1)
    }
    process.env[key] = val
  }
}

loadEnvLocal()

const url = process.env.SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) {
  console.error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY required in .env.local')
  process.exit(1)
}

const headers = {
  apikey: key,
  Authorization: 'Bearer ' + key,
  'Content-Type': 'application/json',
}

type SourceRow = {
  source_id: string
  book: string | null
  subject: string | null
  topic: string | null
  stem: string | null
  options_json: string | null
  possible_key: string | null
  explanation: string | null
  reference: string | null
  needs_review?: string | null
  flags?: string | null
}

const activatePublished = process.argv.includes('--activate')

function toItem(row: SourceRow) {
  const parsed = parseSourceRecord(row)
  if (!parsed.ok) return { item: null as null, issues: parsed.issues, id: parsed.id }
  return {
    item: {
      ...parsed.fields,
      active: activatePublished,
      demo: false,
    },
    issues: [] as SourceParseIssue[],
    id: parsed.id,
  }
}

async function fetchSources(offset: number, limit: number) {
  const r = await fetch(
    `${url}/rest/v1/pb_source_records?select=source_id,book,subject,topic,stem,options_json,possible_key,explanation,reference,needs_review,flags&order=source_id&limit=${limit}&offset=${offset}`,
    { headers },
  )
  if (!r.ok) throw new Error(await r.text())
  return (await r.json()) as SourceRow[]
}

async function upsertBatch(rows: ReturnType<typeof toItem>[]) {
  const body = rows.filter(Boolean)
  if (!body.length) return
  const r = await fetch(`${url}/rest/v1/pb_items?on_conflict=id`, {
    method: 'POST',
    headers: { ...headers, Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify(body),
  })
  if (!r.ok) throw new Error(await r.text())
}

async function main() {
  let offset = 0
  const limit = 200
  let imported = 0
  const skippedIds: { id: string; issues: string[] }[] = []
  for (;;) {
    const sources = await fetchSources(offset, limit)
    if (!sources.length) break
    const valid = []
    for (const s of sources) {
      const result = toItem(s)
      if (result.item) {
        valid.push(result.item)
        imported++
      } else skippedIds.push({ id: result.id || s.source_id, issues: result.issues ?? ['missing_options'] })
    }
    await upsertBatch(valid)
    void imported
    offset += sources.length
    process.stdout.write(`\rImported ${imported}…`)
    if (sources.length < limit) break
  }
  console.log(
    `\nDone. Imported ${imported} items (active=${activatePublished}), quarantined ${skippedIds.length}.`,
  )
  if (!activatePublished) {
    console.log('Draft items only. Publish approved IDs in admin before students see new content.')
  }

  await fetch(`${url}/rest/v1/pb_items?id=like.demo-*`, {
    method: 'PATCH',
    headers: { ...headers, Prefer: 'return=minimal' },
    body: JSON.stringify({ active: false }),
  }).catch(() => null)
  console.log('Synthetic demo-* placeholders set inactive (demo pool unchanged).')

  if (skippedIds.length) {
    const reportPath = resolve(process.cwd(), '../editorial/reports/sync-quarantine.json')
    try {
      const { writeFileSync, mkdirSync } = await import('node:fs')
      mkdirSync(resolve(reportPath, '..'), { recursive: true })
      writeFileSync(reportPath, JSON.stringify({ generatedAt: new Date().toISOString(), skipped: skippedIds }, null, 2))
      console.log('Quarantine report:', reportPath)
    } catch {
      /* optional */
    }
    console.log('First quarantined:', skippedIds.slice(0, 8).map((s) => `${s.id} (${s.issues.join('+')})`).join('; '))
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})