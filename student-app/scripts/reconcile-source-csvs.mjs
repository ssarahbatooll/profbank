#!/usr/bin/env node
/**
 * Structural reports for master + optional candidates CSV (read-only inputs).
 * Master file has multiline fields — use Python validators for full ID/key analysis.
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { spawnSync } from 'node:child_process'

const ROOT = resolve(import.meta.dirname, '../..')
const MASTER = resolve(ROOT, 'editorial/private/medbank_questions.csv')
const VALIDATOR = resolve(ROOT, 'db/scripts/validate_master_csv.py')
const REPORT_DIR = resolve(ROOT, 'editorial/reports')
const candidatesPath = process.argv[2] ? resolve(process.argv[2]) : null

function sha256File(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex')
}

function main() {
  if (!existsSync(MASTER)) {
    console.error('Master CSV not found at', MASTER)
    process.exit(1)
  }
  mkdirSync(REPORT_DIR, { recursive: true })

  let masterValidation = null
  if (existsSync(VALIDATOR)) {
    const run = spawnSync('python3', [VALIDATOR], { encoding: 'utf8', cwd: ROOT })
    if (run.status === 0) {
      try {
        masterValidation = JSON.parse(run.stdout.trim())
      } catch {
        masterValidation = { stdout: run.stdout.slice(0, 2000) }
      }
    } else {
      masterValidation = { error: run.stderr.slice(0, 500) }
    }
  }

  const report = {
    generatedAt: new Date().toISOString(),
    master: {
      path: 'editorial/private/medbank_questions.csv',
      sha256: sha256File(MASTER),
      bytes: statSync(MASTER).size,
      validation: masterValidation,
    },
    candidates: candidatesPath
      ? {
          path: candidatesPath,
          present: existsSync(candidatesPath),
          sha256: existsSync(candidatesPath) ? sha256File(candidatesPath) : null,
          bytes: existsSync(candidatesPath) ? statSync(candidatesPath).size : null,
        }
      : {
          present: false,
          note: 'Pass candidates CSV path as argv[2] when LockinDoc-Candidates.csv is available.',
        },
    sarahReviewQueue: [
      'Admin → Questions → Review',
      'Admin → Reports (student flags)',
      'editorial/reports/sync-quarantine.json after npm run sync-bank-from-source',
    ],
    disclaimer:
      'Not a count of medically approved unique questions. Publish only IDs Sarah signs off in admin.',
  }

  const out = resolve(REPORT_DIR, 'source-reconciliation.json')
  writeFileSync(out, JSON.stringify(report, null, 2))
  console.log('Wrote', out)
  console.log(JSON.stringify(report, null, 2))
}

main()