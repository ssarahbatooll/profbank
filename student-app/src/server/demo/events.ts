import { adminRest } from '../admin/rest'

export async function logDemoEvent(
  eventType: string,
  opts: { userId?: string; guestKey?: string; meta?: Record<string, unknown> },
) {
  try {
    await adminRest('pb_demo_events', {
      method: 'POST',
      body: {
        event_type: eventType,
        user_id: opts.userId ?? null,
        guest_key: opts.guestKey ?? null,
        meta: opts.meta ?? null,
      },
      prefer: 'return=minimal',
    })
  } catch {
    /* analytics must not break study flow */
  }
}