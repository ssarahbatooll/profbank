import { adminRest } from './rest'
import type { AdminContext } from './context'

export async function writeAudit(
  ctx: AdminContext,
  entry: {
    action: string
    target_type?: string
    target_id?: string
    previous_value?: unknown
    new_value?: unknown
    reason?: string
    request_id?: string
  },
) {
  await adminRest('pb_audit_log', {
    method: 'POST',
    body: {
      actor_id: ctx.user.id,
      actor_role: ctx.user.role,
      action: entry.action,
      target_type: entry.target_type ?? null,
      target_id: entry.target_id ?? null,
      previous_value: entry.previous_value ?? null,
      new_value: entry.new_value ?? null,
      reason: entry.reason ?? null,
      request_id: entry.request_id ?? null,
    },
    prefer: 'return=minimal',
  })
}