/**
 * One-shot import: Profbank Cardiac Arrhythmias ZIP (11 MCQs).
 * Usage: node scripts/import-cardiac-arrhythmias-package.mjs /path/to/extracted-package
 */
import { createHash } from 'node:crypto'
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'

const PACKAGE_DIR = process.argv[2] || '/tmp/profbank-cardiac-import'
const CSV_PATH = join(PACKAGE_DIR, 'Profbank-Cardiac-Arrhythmias-11-MCQs.csv')
const IMAGES_DIR = join(PACKAGE_DIR, 'images')
const MANIFEST_PATH = join(PACKAGE_DIR, 'ECG-image-manifest.csv')

const url = process.env.SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) {
  console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY')
  process.exit(1)
}

function loadCsv(path) {
  const py = spawnSync('python3', ['-c', `import csv,json,sys; print(json.dumps(list(csv.DictReader(open(sys.argv[1],newline='',encoding='utf-8')))))`, path], {
    encoding: 'utf8',
  })
  if (py.status !== 0) throw new Error(py.stderr || 'csv parse failed')
  return JSON.parse(py.stdout)
}

const restHeaders = {
  apikey: key,
  Authorization: `Bearer ${key}`,
  'Content-Type': 'application/json',
  Prefer: 'return=representation',
}

const storageHeaders = (contentType) => ({
  apikey: key,
  Authorization: `Bearer ${key}`,
  'Content-Type': contentType,
  'x-upsert': 'true',
})

const ACTOR_ID = '5b648685-0a2b-4c34-83f9-cd19b1487c51'
const BATCH_REASON = 'Import Profbank-Cardiac-Arrhythmias-2027-01-01.zip (11 MCQs)'

function letterToIndex(letter) {
  const i = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.indexOf(String(letter).trim().toUpperCase())
  return i >= 0 ? i : Number(letter)
}

async function rest(path, init = {}) {
  const r = await fetch(`${url}/rest/v1${path}`, {
    ...init,
    headers: { ...restHeaders, ...(init.headers || {}) },
  })
  const text = await r.text()
  let body
  try {
    body = text ? JSON.parse(text) : null
  } catch {
    body = text
  }
  if (!r.ok) throw new Error(`${init.method || 'GET'} ${path} ${r.status}: ${text}`)
  return body
}

async function countItems(filter) {
  const r = await fetch(`${url}/rest/v1/pb_items?${filter}&select=id`, {
    headers: { ...restHeaders, Prefer: 'count=exact' },
  })
  const range = r.headers.get('content-range') || ''
  const m = range.match(/\/(\d+)$/)
  return m ? Number(m[1]) : 0
}

async function maxMed1Numeric() {
  let offset = 0
  let max = 0
  const re = /^MED1-(\d+)$/
  for (;;) {
    const rows = await rest(`/pb_items?select=id&id=like.MED1-*&limit=1000&offset=${offset}`)
    if (!rows.length) break
    for (const { id } of rows) {
      const m = id.match(re)
      if (m) max = Math.max(max, Number(m[1]))
    }
    offset += rows.length
    if (rows.length < 1000) break
  }
  return max
}

async function uploadImage(filename) {
  const path = join(IMAGES_DIR, filename)
  if (!existsSync(path)) throw new Error(`Missing image ${filename}`)
  const bytes = readFileSync(path)
  const sha = createHash('sha256').update(bytes).digest('hex')
  const objectPath = `explanations/${filename}`
  const r = await fetch(`${url}/storage/v1/object/community-images/${objectPath}`, {
    method: 'POST',
    headers: storageHeaders('image/png'),
    body: bytes,
  })
  if (!r.ok) {
    const t = await r.text()
    throw new Error(`Upload ${filename}: ${r.status} ${t}`)
  }
  return { filename, sha, url: `/api/explanation-image?name=${filename}` }
}

function choicesFromRow(row) {
  const choices = ['choice_a', 'choice_b', 'choice_c', 'choice_d', 'choice_e']
    .map((k) => row[k]?.trim())
    .filter(Boolean)
  if (choices.length < 3 || choices.length > 5) throw new Error(`Invalid choice count: ${choices.length}`)
  return choices
}

async function main() {
  const beforeTopic = await countItems('subject=eq.Medicine%20I&topic=eq.Cardiac%20Arrhythmias')
  const beforeActive = await countItems(
    'subject=eq.Medicine%20I&topic=eq.Cardiac%20Arrhythmias&active=eq.true',
  )
  const beforeTotal = await countItems('select=id')

  const manifest = loadCsv(MANIFEST_PATH)
  const imageResults = []
  for (const row of manifest) {
    imageResults.push(await uploadImage(row.filename))
  }

  const rows = loadCsv(CSV_PATH)
  if (rows.length !== 11) throw new Error(`Expected 11 rows, got ${rows.length}`)

  let nextNum = (await maxMed1Numeric()) + 1
  const created = []

  for (const row of rows) {
    const id = `MED1-${String(nextNum++).padStart(4, '0')}`
    const choices = choicesFromRow(row)
    const answer = letterToIndex(row.answer)
    if (answer < 0 || answer >= choices.length) throw new Error(`Bad answer ${row.answer} for ${id}`)

    const body = {
      id,
      subject: 'Medicine I',
      topic: 'Cardiac Arrhythmias',
      stem: row.stem.trim(),
      choices,
      answer,
      why: row.why.trim(),
      ref: row.ref.trim(),
      active: String(row.active).toLowerCase() !== 'false',
      demo: String(row.demo).toLowerCase() === 'true',
      updated_at: new Date().toISOString(),
    }

    await rest('/pb_items', { method: 'POST', body: JSON.stringify(body) })

    await rest('/pb_audit_log', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({
        actor_id: ACTOR_ID,
        actor_role: 'superadmin',
        action: 'question.create',
        target_type: 'question',
        target_id: id,
        new_value: body,
        reason: row.audit_reason?.trim() || BATCH_REASON,
      }),
    })

    created.push({
      id,
      answer: row.answer,
      hasImage: /!\[.*\]\(\/api\/explanation-image/.test(row.stem),
    })
  }

  const afterTopic = await countItems('subject=eq.Medicine%20I&topic=eq.Cardiac%20Arrhythmias')
  const afterActive = await countItems(
    'subject=eq.Medicine%20I&topic=eq.Cardiac%20Arrhythmias&active=eq.true',
  )
  const afterTotal = await countItems('select=id')

  console.log(
    JSON.stringify(
      {
        created,
        imageResults,
        counts: {
          topic: { before: beforeTopic, after: afterTopic, delta: afterTopic - beforeTopic },
          topicActive: { before: beforeActive, after: afterActive, delta: afterActive - beforeActive },
          bankTotal: { before: beforeTotal, after: afterTotal, delta: afterTotal - beforeTotal },
        },
      },
      null,
      2,
    ),
  )
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})