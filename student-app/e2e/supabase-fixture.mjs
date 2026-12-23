// Local, synthetic test double for the Supabase HTTP boundary. Never used by production.
import { createServer } from 'node:http'

const staff = ['admin', 'superadmin'].map((role, i) => ({
  id: `30000000-0000-4000-8000-00000000000${i}`, role, username: role, full_name: i ? 'Arsalan Test' : 'Sarah Test',
  email: `${role}@example.test`, college: 'DIMC', exam: '2030-07-14', blocked: false, plan: 'demo',
}))
const students = Array.from({ length: 62 }, (_, i) => ({
  id: `40000000-0000-4000-8000-${String(i).padStart(12, '0')}`, role: 'student', username: `student_${String(i).padStart(2, '0')}`,
  full_name: i === 0 ? 'Sarah Alexandria Hasnain Al Rahman Wellington Batool' : `Example Student ${i + 1}`,
  blocked: i === 1, college: i < 53 ? 'DIMC' : 'DMC', plan: i % 3 ? 'standard' : 'demo',
  expires: i % 2 ? '2021-12-01T04:00:00Z' : '2030-07-14T04:00:00Z', last_active_at: '2026-12-23T01:00:00Z',
}))
const questions = Array.from({ length: 3 }, (_, i) => ({
  id: `demo-med1-0${i + 1}`, source_id: `demo-med1-0${i + 1}`, subject: 'Medicine I', topic: 'Research methods',
  stem: 'Which study design follows groups with different exposure histories to compare later outcomes?',
  choices: ['Cohort study', 'Case report', 'Case-control study'], answer: 0,
  why: 'A cohort study follows groups defined by exposure and compares their outcomes over time.',
  ref: 'Synthetic browser fixture', active: true, demo: true, needs_review: 'no',
}))
const order = {
  id: '50000000-0000-4000-8000-000000000000', student_id: students[0].id, plan: 'standard', expected_amount_pkr: 1000,
  paid_amount_pkr: null, merchant_txn_id: null, verification_status: 'pending', provider_status: 'pending', created_at: '2026-12-23T01:00:00Z',
}
const tables = {
  pb_items: questions, pb_source_records: questions,
  pb_demo_pool: questions.map((q, i) => ({ question_id: q.id, subject: q.subject, slot: i + 1, guest_visible: true, active: true })),
  pb_medai_examples: [{ question_id: questions[0].id, title: 'Reviewed explanation', body: questions[0].why, category: 'reasoning' }],
  pb_payment_orders: [order],
}
const send = (res, body, status = 200) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)) }
const sid = '60000000-0000-4000-8000-000000000000'
createServer(async (req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1')
  const path = url.pathname
  const query = url.searchParams
  if (path === '/ready') return send(res, { ready: true })
  if (path === '/auth/v1/token' && req.method === 'POST') {
    let raw = ''
    for await (const chunk of req) raw += chunk
    const body = JSON.parse(raw)
    const user = staff.find((existing) => existing.email === body.email)
    return user && body.password === 'fixture-password' ?
      send(res, { user, access_token: `fixture-${user.role}` }) : send(res, { error: 'Invalid login' }, 400)
  }
  if (path === '/rest/v1/rpc/pb_create_device_session') return send(res, sid)
  if (path === '/rest/v1/rpc/pb_validate_device_session') return send(res, true)
  if (path === '/rest/v1/rpc/pb_pay' || path === '/rest/v1/pb_payment_orders' && req.method !== 'GET') {
    return send(res, { error: 'Payment writes are disabled in this fixture' }, 405)
  }
  if (!path.startsWith('/rest/v1/')) return send(res, { error: 'Not found' }, 404)
  if (req.method !== 'GET') return send(res, [])
  const table = path.slice('/rest/v1/'.length)
  let rows = [...(table === 'pb_users' ? [...staff, ...students] : tables[table] ?? [])]
  for (const [field, condition] of query) {
    if (condition.startsWith('eq.')) rows = rows.filter((row) => String(row[field]) === condition.slice(3))
    if (condition.startsWith('in.(')) rows = rows.filter((row) => condition.slice(4, -1).split(',').includes(String(row[field])))
  }
  if (query.has('or') && table === 'pb_users') {
    const term = query.get('or').split('%')[1]?.toLowerCase()
    if (term) rows = rows.filter((row) => `${row.username} ${row.full_name}`.toLowerCase().includes(term))
  }
  const count = rows.length
  if (req.headers.prefer?.includes('count=exact')) res.setHeader('content-range', `0-0/${count}`)
  const offset = Number(query.get('offset')) || 0
  return send(res, rows.slice(offset, offset + (Number(query.get('limit')) || rows.length)))
}).listen(3199, '127.0.0.1')
