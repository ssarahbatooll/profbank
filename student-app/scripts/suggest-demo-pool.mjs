#!/usr/bin/env node
/**
 * Suggest 5 source IDs per subject (editorially OK) for demo pool assignment.
 * Does not modify pb_demo_pool — prints JSON for Sarah/admin review.
 */
import { config } from 'dotenv'
import { resolve } from 'node:path'

config({ path: resolve(process.cwd(), '.env.local') })

const url = process.env.SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) {
  console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in student-app/.env.local')
  process.exit(1)
}

const SUBJECTS = [
  'Medicine I',
  'Medicine II',
  'Obstetrics',
  'Gynaecology',
  'Paediatrics',
  'Surgery I',
  'Surgery II',
]

const headers = {
  apikey: key,
  Authorization: `Bearer ${key}`,
}

async function fetchJson(path) {
  const r = await fetch(`${url}/rest/v1/${path}`, { headers })
  if (!r.ok) throw new Error(`${path} → ${r.status}`)
  return r.json()
}

const suggestions = {}
for (const subject of SUBJECTS) {
  const rows = await fetchJson(
    `pb_source_records?subject=eq.${encodeURIComponent(subject)}&needs_review=neq.yes&select=source_id,topic&order=source_id&limit=7`,
  )
  suggestions[subject] = rows.map((r) => ({ source_id: r.source_id, topic: r.topic }))
}

console.log(JSON.stringify({ generatedAt: new Date().toISOString(), suggestions }, null, 2))