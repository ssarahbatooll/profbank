#!/usr/bin/env node
import { spawnSync } from 'node:child_process'

const r = spawnSync('python3', ['db/scripts/import_source_csv.py'], {
  stdio: 'inherit',
  env: process.env,
})
process.exit(r.status ?? 1)