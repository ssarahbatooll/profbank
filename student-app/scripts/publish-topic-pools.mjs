/**
 * Replace the live published bank with the owner topic-divided CSVs.
 * Does not read or modify editorial/private/medbank_questions.csv.
 */
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const FILES = [
  ['Medicine I', '/Users/suniya/Downloads/Medicine_1_MCQs (1).csv'],
  ['Medicine II', '/Users/suniya/Downloads/Medicine_2_MCQs (1).csv'],
  ['Surgery I', '/Users/suniya/Downloads/Surgery_1_MCQs (1).csv'],
  ['Surgery II', '/Users/suniya/Downloads/Surgery_2_MCQs (1).csv'],
  ['Obstetrics', '/Users/suniya/Downloads/Obstetrics_MCQs (1).csv'],
  ['Gynaecology', '/Users/suniya/Downloads/Gynecology_MCQs (1).csv'],
  ['Paediatrics', '/Users/suniya/Downloads/Pediatrics_MCQs (1).csv'],
]

function parseCsv(text) {
  const rows = []
  let row = []
  let field = ''
  let i = 0
  let inQ = false
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1)
  while (i < text.length) {
    const c = text[i]
    if (inQ) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i += 2
          continue
        }
        inQ = false
        i++
        continue
      }
      field += c
      i++
      continue
    }
    if (c === '"') {
      inQ = true
      i++
      continue
    }
    if (c === ',') {
      row.push(field)
      field = ''
      i++
      continue
    }
    if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(field)
      field = ''
      if (row.some((x) => x !== '')) rows.push(row)
      row = []
      i++
      continue
    }
    field += c
    i++
  }
  if (field || row.length) {
    row.push(field)
    if (row.some((x) => x !== '')) rows.push(row)
  }
  return rows
}

function hashSeed(id) {
  return createHash('sha256').update(id).digest().readUInt32BE(0)
}

const overrides = JSON.parse(
  readFileSync(resolve(process.cwd(), '../editorial/private/published-2026-12-25/choice-overrides.json'), 'utf8'),
)

function pickDistractors(id, answer, existing, pool, need) {
  const blocked = new Set([answer, ...existing])
  if (Array.isArray(overrides[id]) && overrides[id].length) {
    const curated = [...new Set(overrides[id].filter((text) => text && !blocked.has(text)))]
    if (curated.length < need) throw new Error('Override choices incomplete: ' + id)
    return curated.slice(0, Math.max(need, 5 - existing.length))
  }
  const unique = [...new Set(pool.filter((text) => text && !blocked.has(text)))]
  const start = unique.length ? hashSeed(id) % unique.length : 0
  const rotated = unique.slice(start).concat(unique.slice(0, start))
  return rotated.slice(0, need)
}

function loadItems() {
  const raw = []
  for (const [moduleName, file] of FILES) {
    const rows = parseCsv(readFileSync(file, 'utf8'))
    const header = rows[0]
    const idx = Object.fromEntries(header.map((h, i) => [h, i]))
    for (const r of rows.slice(1)) {
      const choices = ['option_a', 'option_b', 'option_c', 'option_d', 'option_e']
        .map((k) => (r[idx[k]] || '').trim())
        .filter(Boolean)
      raw.push({
        id: r[idx.question_id],
        subject: (r[idx.module] || r[idx.subject] || moduleName).trim(),
        topic: (r[idx.topic] || '').trim(),
        stem: (r[idx.stem] || '').trim(),
        choices,
        letter: (r[idx.correct_answer_letter] || '').trim().toUpperCase(),
        answerText: (r[idx.correct_answer_text] || '').trim(),
        why: (r[idx.explanation] || '').trim(),
        ref: (r[idx.reference] || '').trim() || 'Source bank',
      })
    }
  }

  const byTopic = new Map()
  const bySubject = new Map()
  for (const item of raw) {
    const topicKey = item.subject + '::' + item.topic
    if (!byTopic.has(topicKey)) byTopic.set(topicKey, [])
    if (!bySubject.has(item.subject)) bySubject.set(item.subject, [])
    byTopic.get(topicKey).push(item.answerText)
    bySubject.get(item.subject).push(item.answerText)
  }

  const completed = []
  for (const item of raw) {
    const choices = [...item.choices]
    let added = []
    if (choices.length < 3) {
      const need = Math.max(1, 3 - choices.length)
      if (!Array.isArray(overrides[item.id]) || !overrides[item.id].length) {
        throw new Error('Missing curated choices: ' + item.id)
      }
      added = pickDistractors(
        item.id,
        item.answerText,
        choices,
        byTopic.get(item.subject + '::' + item.topic) || [],
        need,
      )
      choices.push(...added)
    }
    const answer = choices.findIndex((choice) => choice === item.answerText)
    if (answer < 0) throw new Error('Answer missing from choices: ' + item.id)
    if (new Set(choices).size !== choices.length) throw new Error('Duplicate choices: ' + item.id)
    if (choices.length < 3 || choices.length > 5) throw new Error('Choice count invalid: ' + item.id)
    if (!item.stem || !item.topic || !item.why) throw new Error('Incomplete row: ' + item.id)
    completed.push({
      id: item.id,
      subject: item.subject,
      topic: item.topic,
      stem: item.stem,
      choices,
      answer,
      why: item.why,
      ref: item.ref,
      active: true,
      demo: false,
      completedChoices: added,
    })
  }
  return completed
}

const items = loadItems()
const outDir = resolve(process.cwd(), '../editorial/private/published-2026-12-25')
mkdirSync(outDir, { recursive: true })
writeFileSync(
  resolve(outDir, 'published-items.json'),
  JSON.stringify(
    items.map(({ completedChoices, ...item }) => ({ ...item, completedChoices })),
    null,
    2,
  ),
)
writeFileSync(
  resolve(outDir, 'choice-completions.json'),
  JSON.stringify(
    items.filter((item) => item.completedChoices.length).map((item) => ({
      id: item.id,
      subject: item.subject,
      topic: item.topic,
      added: item.completedChoices,
      choices: item.choices,
    })),
    null,
    2,
  ),
)

const apply = process.argv.includes('--apply')
console.log(JSON.stringify({
  items: items.length,
  completedChoices: items.filter((item) => item.completedChoices.length).length,
  subjects: Object.fromEntries(
    [...new Set(items.map((item) => item.subject))].map((subject) => [
      subject,
      items.filter((item) => item.subject === subject).length,
    ]),
  ),
  apply,
}))

if (!apply) process.exit(0)

const url = process.env.SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) {
  console.error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY required')
  process.exit(1)
}
const headers = {
  apikey: key,
  Authorization: 'Bearer ' + key,
  'Content-Type': 'application/json',
}

async function rest(path, init = {}) {
  const r = await fetch(url + path, { ...init, headers: { ...headers, ...(init.headers || {}) } })
  const text = await r.text()
  if (!r.ok) throw new Error(path + ' ' + r.status + ' ' + text.slice(0, 400))
  return text ? JSON.parse(text) : null
}

const before = await fetch(url + '/rest/v1/pb_items?active=eq.true&select=id&limit=1', {
  headers: { ...headers, Prefer: 'count=exact' },
})
console.log('published_before', before.headers.get('content-range'))

await rest('/rest/v1/pb_items?active=eq.true', {
  method: 'PATCH',
  headers: { Prefer: 'return=minimal' },
  body: JSON.stringify({ active: false }),
})

for (let i = 0; i < items.length; i += 100) {
  const batch = items.slice(i, i + 100).map(({ completedChoices, ...item }) => item)
  await rest('/rest/v1/pb_items?on_conflict=id', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify(batch),
  })
  console.log('upserted', Math.min(i + 100, items.length), '/', items.length)
}

const after = await fetch(url + '/rest/v1/pb_items?active=eq.true&select=id&limit=1', {
  headers: { ...headers, Prefer: 'count=exact' },
})
console.log('published_after', after.headers.get('content-range'))

const subjects = {}
for (let offset = 0; offset < 10000; offset += 1000) {
  const page = await rest(
    `/rest/v1/pb_items?active=eq.true&select=id,subject,topic&order=id&limit=1000&offset=${offset}`,
  )
  if (!page.length) break
  for (const row of page) subjects[row.subject] = (subjects[row.subject] || 0) + 1
}
console.log('published_subjects', subjects)
