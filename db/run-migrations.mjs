#!/usr/bin/env node
/**
 * Applies db/migrations/*.sql in order.
 *
 * Env (any one connection strategy):
 *   DATABASE_URL
 *   SUPABASE_TRANSACTION_POOLER + SUPABASE_DATABASE_PASSWORD
 *
 * Local: npm run db:migrate  (loads student-app/.env.local)
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'
import { resolveDatabaseUrl } from './resolve-database-url.mjs'

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'migrations')

let url
try {
  url = resolveDatabaseUrl()
} catch (e) {
  console.error(e instanceof Error ? e.message : e)
  process.exit(1)
}

if (!url) {
  console.error(
    'Set DATABASE_URL or SUPABASE_TRANSACTION_POOLER (+ SUPABASE_DATABASE_PASSWORD) in student-app/.env.local',
  )
  process.exit(1)
}

const files = fs
  .readdirSync(dir)
  .filter((f) => f.endsWith('.sql') && !f.endsWith('.rollback.sql'))
  .sort()
const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } })
await client.connect()
try {
  await client.query(`
    create table if not exists public._pb_schema_migrations (
      filename text primary key,
      applied_at timestamptz not null default now()
    );
  `)
  const applied = new Set(
    (await client.query('select filename from public._pb_schema_migrations')).rows.map(
      (r) => r.filename,
    ),
  )

  for (const f of files) {
    if (applied.has(f)) {
      console.log('Skip', f, '(already applied)')
      continue
    }
    const sql = fs.readFileSync(path.join(dir, f), 'utf8')
    const selfManaged = /^\s*begin;/i.test(sql)
    console.log('Applying', f, '…')
    if (!selfManaged) await client.query('begin')
    try {
      await client.query(sql)
      await client.query('insert into public._pb_schema_migrations (filename) values ($1)', [f])
      if (!selfManaged) await client.query('commit')
      console.log('  ok')
    } catch (err) {
      if (!selfManaged) await client.query('rollback')
      throw err
    }
  }
  console.log('Migrations up to date.')
} finally {
  await client.end()
}