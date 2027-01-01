import { pickNextNumericQuestionId, QUESTION_ID_PREFIX } from '@/lib/admin-question-id'
import { bankTopicForSelection, selectionValid } from '@/lib/admin-topics'
import { requireAnswerIndex } from '@/lib/answer-key'
import { sourceToItemFields } from '@/lib/source-parse'
import { writeAudit } from './audit'
import type { AdminContext } from './context'
import { hasPermission } from './permissions'
import { adminRest } from './rest'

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
  if (!hasPermission(ctx.user.role, 'business.payments')) throw new Error('Forbidden')
  const { activateVerifiedOrder } = await import('../billing/orchestrator')
  const result = await activateVerifiedOrder({
    orderId,
    operatorId: ctx.user.id,
    transactionReference: merchantTxnId,
    paidAmountPkr: paidAmount,
    reason,
  })
  await writeAudit(ctx, {
    action: result.alreadyVerified ? 'payment.verify_noop' : 'payment.verify',
    target_type: 'payment_order',
    target_id: orderId,
    new_value: { merchantTxnId, paidAmount, subscriptionId: result.subscriptionId },
    reason,
  })
}

export async function rejectPaymentOrder(ctx: AdminContext, orderId: string, reason: string) {
  if (!hasPermission(ctx.user.role, 'business.payments')) throw new Error('Forbidden')
  const { rejectManualPayment } = await import('../billing/orchestrator')
  await rejectManualPayment({ orderId, operatorId: ctx.user.id, reason })
  await writeAudit(ctx, {
    action: 'payment.reject',
    target_type: 'payment_order',
    target_id: orderId,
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

function requireSuperadmin(ctx: AdminContext) {
  if (ctx.user.role !== 'superadmin') throw new Error('Only a superadmin can add questions.')
}

async function allocateQuestionId(subject: string): Promise<string> {
  const prefix = QUESTION_ID_PREFIX[subject]
  if (!prefix) throw new Error('Choose a supported module.')
  const rows = await adminRest<{ id: string }[]>(
    `pb_items?select=id&id=like.${encodeURIComponent(`${prefix}-*`)}&order=id.desc&limit=400`,
  )
  return pickNextNumericQuestionId(prefix, rows.map((row) => row.id))
}

export async function createPublishedItem(
  ctx: AdminContext,
  input: {
    subject: string
    mainTopic: string
    subtopic: string
    patch: ItemPatch
    itemId?: string
  },
  reason: string,
) {
  requireSuperadmin(ctx)
  if (!selectionValid(input.subject, input.mainTopic, input.subtopic)) {
    throw new Error('Choose a module, topic, and subtopic.')
  }
  const patch = { ...input.patch }
  if (patch.choices.length < 3 || patch.choices.length > 5) throw new Error('Need 3–5 choices')
  patch.answer = requireAnswerIndex(patch.answer, patch.choices)
  if (!patch.stem.trim()) throw new Error('Write a question stem.')
  if (!patch.why.trim()) throw new Error('Add an explanation.')
  if (!patch.ref.trim()) patch.ref = 'Pending clinical review'

  const topic = bankTopicForSelection(input.subject, input.mainTopic, input.subtopic)
  let id = (input.itemId ?? '').trim()
  if (id) {
    const taken = await adminRest<{ id: string }[]>(`pb_items?id=eq.${encodeURIComponent(id)}&select=id&limit=1`)
    if (taken[0]) throw new Error('That question id is already in use.')
  } else {
    id = await allocateQuestionId(input.subject)
  }

  await adminRest('pb_items', {
    method: 'POST',
    body: {
      id,
      subject: input.subject,
      topic,
      stem: patch.stem.trim(),
      choices: patch.choices.map((choice) => choice.trim()),
      answer: patch.answer,
      why: patch.why.trim(),
      ref: patch.ref.trim(),
      active: patch.active,
      demo: patch.demo,
      updated_at: new Date().toISOString(),
    },
    prefer: 'return=minimal',
  })

  await writeAudit(ctx, {
    action: 'question.create',
    target_type: 'question',
    target_id: id,
    new_value: { subject: input.subject, topic, ...patch },
    reason,
  })
  return id
}

export async function updatePublishedItem(
  ctx: AdminContext,
  itemId: string,
  patch: ItemPatch,
  reason: string,
) {
  if (!hasPermission(ctx.user.role, 'academics.questions')) throw new Error('Forbidden')
  if (patch.choices.length < 3 || patch.choices.length > 5) throw new Error('Need 3–5 choices')
  patch.answer = requireAnswerIndex(patch.answer, patch.choices)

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

export async function publishFromSource(
  ctx: AdminContext,
  sourceId: string,
  options: { activate: boolean; demo: boolean; reason: string },
) {
  if (!hasPermission(ctx.user.role, 'academics.questions')) throw new Error('Forbidden')
  const sources = await adminRest<Record<string, unknown>[]>(
    `pb_source_records?source_id=eq.${encodeURIComponent(sourceId)}&select=*&limit=1`,
  )
  if (!sources[0]) throw new Error('Source record not found')
  const fields = sourceToItemFields(sources[0] as Parameters<typeof sourceToItemFields>[0])
  const existing = await adminRest<{ active: boolean }[]>(
    `pb_items?id=eq.${encodeURIComponent(fields.id)}&select=active&limit=1`,
  )
  const body = {
    ...fields,
    active: options.activate,
    demo: options.demo,
    updated_at: new Date().toISOString(),
  }
  if (existing.length) {
    await adminRest(`pb_items?id=eq.${encodeURIComponent(fields.id)}`, {
      method: 'PATCH',
      body,
      prefer: 'return=minimal',
    })
  } else {
    await adminRest('pb_items', {
      method: 'POST',
      body,
      prefer: 'return=minimal',
    })
  }
  const versionId = `${fields.id}-v${Date.now()}`
  await adminRest('pb_question_versions', {
    method: 'POST',
    body: {
      id: versionId,
      source_id: fields.id,
      version: 1,
      subject: fields.subject,
      topic: fields.topic,
      stem: fields.stem,
      choices: fields.choices,
      answer: fields.answer,
      why: fields.why,
      ref: fields.ref,
      publication_status: options.activate ? 'published' : 'approved',
      reviewer: ctx.user.username,
      reviewed_at: new Date().toISOString(),
      demo: options.demo,
    },
    prefer: 'return=minimal',
  }).catch(() => null)

  await writeAudit(ctx, {
    action: options.activate ? 'question.publish' : 'question.approve_draft',
    target_type: 'source',
    target_id: sourceId,
    new_value: { active: options.activate, demo: options.demo },
    reason: options.reason,
  })
  return fields.id
}

export async function publishFromSourceBatch(
  ctx: AdminContext,
  sourceIds: string[],
  options: { activate: boolean; demo: boolean; reason: string },
) {
  if (!hasPermission(ctx.user.role, 'academics.questions')) throw new Error('Forbidden')
  const capped = sourceIds.slice(0, 20)
  const results: { id: string; ok: boolean; error?: string }[] = []
  for (const id of capped) {
    try {
      await publishFromSource(ctx, id, options)
      results.push({ id, ok: true })
    } catch (e) {
      results.push({
        id,
        ok: false,
        error: e instanceof Error ? e.message : 'Failed',
      })
    }
  }
  return results
}

export async function setDemoPoolSlot(
  ctx: AdminContext,
  questionId: string,
  slot: number,
  guestVisible: boolean,
  subject: string,
) {
  if (!hasPermission(ctx.user.role, 'academics.questions')) throw new Error('Forbidden')
  const items = await adminRest<{ id: string }[]>(
    `pb_items?id=eq.${encodeURIComponent(questionId)}&select=id&limit=1`,
  )
  if (!items[0]) throw new Error('Question must exist in pb_items first (publish from source)')
  await adminRest('pb_demo_pool', {
    method: 'POST',
    body: {
      question_id: questionId,
      subject,
      slot,
      guest_visible: guestVisible,
      active: true,
    },
    prefer: 'resolution=merge-duplicates,return=minimal',
  })
  await writeAudit(ctx, {
    action: 'demo.pool.assign',
    target_type: 'demo_pool',
    target_id: questionId,
    new_value: { slot, guestVisible, subject },
    reason: 'Demo pool update',
  })
}

export async function removeDemoPoolSlot(ctx: AdminContext, questionId: string) {
  if (!hasPermission(ctx.user.role, 'academics.questions')) throw new Error('Forbidden')
  await adminRest(`pb_demo_pool?question_id=eq.${encodeURIComponent(questionId)}`, {
    method: 'DELETE',
    prefer: 'return=minimal',
  })
  await writeAudit(ctx, {
    action: 'demo.pool.remove',
    target_type: 'demo_pool',
    target_id: questionId,
    reason: 'Removed from demo pool',
  })
}

export async function patchDemoSettings(ctx: AdminContext, value: Record<string, unknown>) {
  if (!hasPermission(ctx.user.role, 'academics.questions')) throw new Error('Forbidden')
  const current = await adminRest<{ value: Record<string, unknown> }[]>(
    'pb_platform_settings?key=eq.demo&select=value&limit=1',
  )
  const merged = { ...(current[0]?.value ?? {}), ...value }
  await adminRest('pb_platform_settings?key=eq.demo', {
    method: 'PATCH',
    body: { value: merged, updated_by: ctx.user.id, updated_at: new Date().toISOString() },
    prefer: 'return=minimal',
  })
  await writeAudit(ctx, {
    action: 'demo.settings',
    target_type: 'platform',
    target_id: 'demo',
    new_value: merged,
    reason: 'Demo settings update',
  })
}

export async function updateQuestionReportStatus(
  ctx: AdminContext,
  reportId: string,
  status: string,
  resolutionNotes: string,
) {
  if (!hasPermission(ctx.user.role, 'academics.questions')) throw new Error('Forbidden')
  const allowed = [
    'new',
    'under_review',
    'awaiting_correction',
    'corrected',
    'resolved',
    'dismissed',
  ]
  if (!allowed.includes(status)) throw new Error('Invalid status')
  await adminRest(`pb_question_reports?id=eq.${encodeURIComponent(reportId)}`, {
    method: 'PATCH',
    body: {
      status,
      resolution_notes: resolutionNotes || null,
      updated_at: new Date().toISOString(),
      assigned_to: ctx.user.id,
    },
    prefer: 'return=minimal',
  })
  await writeAudit(ctx, {
    action: 'report.status',
    target_type: 'question_report',
    target_id: reportId,
    new_value: { status, resolutionNotes },
    reason: 'Report queue update',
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