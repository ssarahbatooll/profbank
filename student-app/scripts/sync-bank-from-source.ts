/**
 * Publish pb_source_records → pb_items for the study bank (idempotent).
 * Does not read or modify editorial/private/medbank_questions.csv.
 */
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { sourceToItemFields } from '../src/lib/source-parse'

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
}

function toItem(row: SourceRow) {
  try {
    const fields = sourceToItemFields(row)
    return {
      ...fields,
      active: true,
      demo: false,
    }
  } catch {
    return null
  }
}

async function fetchSources(offset: number, limit: number) {
  const r = await fetch(
    `${url}/rest/v1/pb_source_records?select=source_id,book,subject,topic,stem,options_json,possible_key,explanation,reference&order=source_id&limit=${limit}&offset=${offset}`,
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
  let published = 0
  const skippedIds: string[] = []
  for (;;) {
    const sources = await fetchSources(offset, limit)
    if (!sources.length) break
    const valid = []
    for (const s of sources) {
      const item = toItem(s)
      if (item) valid.push(item)
      else skippedIds.push(s.source_id)
    }
    await upsertBatch(valid)
    published += valid.length
    offset += sources.length
    process.stdout.write(`\rPublished ${published}…`)
    if (sources.length < limit) break
  }
  console.log(`\nDone. Published ${published} items, skipped ${skippedIds.length}.`)

  await fetch(`${url}/rest/v1/pb_items?id=like.demo-*`, {
    method: 'PATCH',
    headers: { ...headers, Prefer: 'return=minimal' },
    body: JSON.stringify({ active: false }),
  }).catch(() => null)
  console.log('Synthetic demo-* placeholders set inactive (demo pool unchanged).')

  if (skippedIds.length) {
    console.log('Skipped IDs need options_json repair in editorial before publish.')
    console.log('First skipped:', skippedIds.slice(0, 15).join(', '))
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})