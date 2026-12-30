import { NextResponse } from 'next/server'
import { getAdminContext } from '@/server/admin/context'
import { hasPermission } from '@/server/admin/permissions'
import { improveWording } from '@/server/medai/run'
import { isSameOriginMutation } from '@/server/same-origin-request'

export const maxDuration = 60

export async function POST(req: Request) {
  try {
    if (!isSameOriginMutation(req)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const ctx = await getAdminContext()
    if (!ctx || !hasPermission(ctx.user.role, 'academics.questions')) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const body = (await req.json()) as { field?: unknown; text?: unknown; context?: unknown }
    const field = String(body.field ?? '')
    if (!['stem', 'choices', 'why'].includes(field)) return NextResponse.json({ error: 'Unknown field.' }, { status: 400 })
    const text = await improveWording(ctx.user.id, field, String(body.text ?? ''), String(body.context ?? ''))
    return NextResponse.json({ text })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Could not suggest wording.' }, { status: 400 })
  }
}
