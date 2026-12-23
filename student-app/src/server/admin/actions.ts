import { getEnv } from '../env'
import { writeAudit } from './audit'
import type { AdminContext } from './context'
import { hasPermission } from './permissions'
import { adminRest, adminRpc } from './rest'

export async function setStudentBlocked(
  ctx: AdminContext,
  studentId: string,
  blocked: boolean,
  reason: string,
) {
  if (!hasPermission(ctx.user.role, 'students.write')) throw new Error('Forbidden')
  const rows = await adminRest<{ blocked: boolean }[]>(
    `pb_users?id=eq.${studentId}&role=eq.student&select=blocked&limit=1`,
  )
  if (!rows[0]) throw new Error('Student not found')
  await adminRest(`pb_users?id=eq.${studentId}&role=eq.student`, {
    method: 'PATCH',
    body: { blocked },
    prefer: 'return=minimal',
  })
  if (blocked) {
    const { revokeAllDeviceSessions } = await import('../device-sessions')
    await revokeAllDeviceSessions(studentId).catch(() => null)
  }
  await writeAudit(ctx, {
    action: blocked ? 'student.suspend' : 'student.reactivate',
    target_type: 'student',
    target_id: studentId,
    previous_value: { blocked: rows[0].blocked },
    new_value: { blocked },
    reason,
  })
}

export async function extendSubscription(
  ctx: AdminContext,
  studentId: string,
  days: number,
  reason: string,
  complimentary = false,
) {
  if (!hasPermission(ctx.user.role, 'business.subscriptions')) throw new Error('Forbidden')
  if (days < 1 || days > 366) throw new Error('Invalid duration')
  const rows = await adminRest<{ expires: string | null; plan: string }[]>(
    `pb_users?id=eq.${studentId}&role=eq.student&select=expires,plan&limit=1`,
  )
  if (!rows[0]) throw new Error('Student not found')
  const base = Math.max(Date.now(), Date.parse(rows[0].expires ?? '') || Date.now())
  const expires = new Date(base + days * 86400000).toISOString()
  const plan = rows[0].plan === 'demo' ? 'standard' : rows[0].plan
  await adminRest(`pb_users?id=eq.${studentId}`, {
    method: 'PATCH',
    body: { expires, plan: plan === 'demo' ? 'standard' : plan },
    prefer: 'return=minimal',
  })
  await writeAudit(ctx, {
    action: complimentary ? 'subscription.complimentary' : 'subscription.extend',
    target_type: 'student',
    target_id: studentId,
    previous_value: { expires: rows[0].expires, plan: rows[0].plan },
    new_value: { expires, days, complimentary },
    reason,
  })
}

export async function verifyPaymentOrder(
  ctx: AdminContext,
  orderId: string,
  merchantTxnId: string,
  paidAmount: number,
  reason: string,
) {
  if (ctx.user.role !== 'superadmin') throw new Error('Superadmin only')
  const orders = await adminRest<
    { id: string; student_id: string; plan: string; expected_amount_pkr: number }[]
  >(`pb_payment_orders?id=eq.${orderId}&select=id,student_id,plan,expected_amount_pkr&limit=1`)
  const order = orders[0]
  if (!order) throw new Error('Order not found')
  await adminRest(`pb_payment_orders?id=eq.${orderId}`, {
    method: 'PATCH',
    body: {
      merchant_txn_id: merchantTxnId.trim().toUpperCase(),
      paid_amount_pkr: paidAmount,
      provider_status: 'successful',
      verification_status: 'verified',
      verified_by: ctx.user.id,
      verified_at: new Date().toISOString(),
      notes: reason,
    },
    prefer: 'return=minimal',
  })
  const env = getEnv()
  const renewal =
    order.plan === 'standard'
      ? Number(env.STANDARD_RENEWAL) || 0
      : Number(env.MEDAI_RENEWAL) || 0
  await adminRpc('pb_pay', {
    uid: order.student_id,
    operator_id: ctx.user.id,
    txn: merchantTxnId,
    tier: order.plan,
    pkr: paidAmount,
    renewal: renewal || paidAmount,
  })
  await writeAudit(ctx, {
    action: 'payment.verify',
    target_type: 'payment_order',
    target_id: orderId,
    new_value: { merchantTxnId, paidAmount },
    reason,
  })
}

export type ItemPatch = {
  stem: string
  choices: string[]
  answer: number
  why: string
  ref: string
  active: boolean
  demo: boolean
}

export async function updatePublishedItem(
  ctx: AdminContext,
  itemId: string,
  patch: ItemPatch,
  reason: string,
) {
  if (!hasPermission(ctx.user.role, 'academics.questions')) throw new Error('Forbidden')
  if (patch.choices.length < 3 || patch.choices.length > 5) throw new Error('Need 3–5 choices')
  if (patch.answer < 0 || patch.answer >= patch.choices.length) throw new Error('Invalid answer index')

  const rows = await adminRest<Record<string, unknown>[]>(
    `pb_items?id=eq.${encodeURIComponent(itemId)}&select=*&limit=1`,
  )
  if (!rows[0]) throw new Error('Question not found')
  const prev = rows[0]

  await adminRest(`pb_items?id=eq.${encodeURIComponent(itemId)}`, {
    method: 'PATCH',
    body: {
      stem: patch.stem.trim(),
      choices: patch.choices.map((c) => c.trim()),
      answer: patch.answer,
      why: patch.why.trim(),
      ref: patch.ref.trim(),
      active: patch.active,
      demo: patch.demo,
      updated_at: new Date().toISOString(),
    },
    prefer: 'return=minimal',
  })

  await adminRest('pb_item_revisions', {
    method: 'POST',
    body: {
      item_id: itemId,
      editor_id: ctx.user.id,
      snapshot: prev,
    },
    prefer: 'return=minimal',
  })

  await writeAudit(ctx, {
    action: 'question.update',
    target_type: 'question',
    target_id: itemId,
    previous_value: prev,
    new_value: patch,
    reason,
  })
}

export async function setMedaiPaused(ctx: AdminContext, paused: boolean, reason: string) {
  if (!hasPermission(ctx.user.role, 'medai.manage')) throw new Error('Forbidden')
  const current = await adminRest<{ value: Record<string, unknown> }[]>(
    'pb_platform_settings?key=eq.medai&select=value&limit=1',
  )
  const value = { ...(current[0]?.value ?? {}), paused }
  await adminRest('pb_platform_settings?key=eq.medai', {
    method: 'PATCH',
    body: { value, updated_by: ctx.user.id, updated_at: new Date().toISOString() },
    prefer: 'return=minimal',
  })
  await writeAudit(ctx, {
    action: paused ? 'medai.pause' : 'medai.resume',
    target_type: 'platform',
    target_id: 'medai',
    new_value: value,
    reason,
  })
}