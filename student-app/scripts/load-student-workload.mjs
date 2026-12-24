#!/usr/bin/env node
/**
 * Simulated student workload against a NON-production base URL.
 * Usage: BASE_URL=http://127.0.0.1:3000 STUDENTS=50 node scripts/load-student-workload.mjs
 */
const base = (process.env.BASE_URL || 'http://127.0.0.1:3000').replace(/\/$/, '')
const students = Math.max(1, Number(process.env.STUDENTS || 10))
const mockMedai = process.env.MOCK_MEDAI !== '0'

const latencies = []

async function timed(name, fn) {
  const t0 = performance.now()
  try {
    await fn()
    latencies.push({ name, ms: performance.now() - t0, ok: true })
  } catch (e) {
    latencies.push({ name, ms: performance.now() - t0, ok: false, error: String(e) })
  }
}

async function studentLoop(i) {
  await timed(`student-${i}-health`, async () => {
    const r = await fetch(`${base}/`)
    if (!r.ok) throw new Error(`home ${r.status}`)
  })
}

console.log(`Load test: ${students} virtual students → ${base}`)
await Promise.all(Array.from({ length: students }, (_, i) => studentLoop(i + 1)))

const ok = latencies.filter((l) => l.ok)
const fail = latencies.filter((l) => !l.ok)
const sorted = [...ok.map((l) => l.ms)].sort((a, b) => a - b)
const pct = (p) => sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))] ?? 0

console.log({
  students,
  mockMedai,
  requests: latencies.length,
  errors: fail.length,
  medianMs: pct(50),
  p95Ms: pct(95),
  p99Ms: pct(99),
})

if (fail.length) {
  console.error('Sample failures:', fail.slice(0, 3))
  process.exitCode = 1
}