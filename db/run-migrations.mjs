#!/usr/bin/env node
/**
 * Applies db/migrations/*.sql in order. Requires DATABASE_URL (Supabase → Settings → Database).
 * Usage: DATABASE_URL='postgresql://...' node db/run-migrations.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'migrations')
const url = process.env.DATABASE_URL
if (!url) {
  console.error('Set DATABASE_URL to your Supabase Postgres connection string.')
  process.exit(1)
}

const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()
const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } })
await client.connect()
try {
  for (const f of files) {
    const sql = fs.readFileSync(path.join(dir, f), 'utf8')
    console.log('Applying', f, '…')
    await client.query(sql)
    console.log('  ok')
  }
  console.log('All migrations applied.')
} finally {
  await client.end()
}