#!/usr/bin/env node
/**
 * Post-import reconciliation counts (source archive vs published items).
 * Usage: node --env-file=student-app/.env.local db/scripts/import-reconcile.mjs
 */
import pg from 'pg'
import { resolveDatabaseUrl } from '../resolve-database-url.mjs'

const url = resolveDatabaseUrl()
if (!url) {
  console.error('Configure SUPABASE_SESSION_POOLER + password or DATABASE_URL')
  process.exit(1)
}

const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } })
await client.connect()
try {
  const counts = await client.query(`
    select
      (select count(*)::int from pb_source_records) as source_rows,
      (select count(*)::int from pb_import_batches) as import_batches,
      (select count(*)::int from pb_items) as pb_items_total,
      (select count(*)::int from pb_items where active) as pb_items_active,
      (select count(*)::int from pb_items where demo) as pb_items_demo,
      (select count(*)::int from pb_demo_pool) as demo_pool_slots
  `)
  console.log(JSON.stringify(counts.rows[0], null, 2))
  const batch = await client.query(
    'select id, label, master_sha256, row_count, created_at from pb_import_batches order by created_at desc limit 1',
  )
  if (batch.rows[0]) {
    console.log('latest_batch', batch.rows[0])
  }
} finally {
  await client.end()
}