import { AppError } from '@/lib/engine'
import {
  extendSubscription,
  patchDemoSettings,
  publishFromSource,
  publishFromSourceBatch,
  removeDemoPoolSlot,
  setDemoPoolSlot,
  setMedaiPaused,
  setStudentBlocked,
  updatePublishedItem,
  updateQuestionReportStatus,
  verifyPaymentOrder,
  rejectPaymentOrder,
} from '@/server/admin/actions'
import { getAdminContext } from '@/server/admin/context'
import { getDashboardStats, listStudents, getStudent, listAudit } from '@/server/admin/queries'
import { hasPermission } from '@/server/admin/permissions'
import { NextResponse } from 'next/server'

type Body = Record<string, unknown> & { op: string }

export async function POST(req: Request) {
  try {
    const ctx = await getAdminContext()
    if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = (await req.json()) as Body

    switch (body.op) {
      case 'dashboard':
        if (!hasPermission(ctx.user.role, 'overview.dashboard')) throw new AppError('Forbidden')
        return NextResponse.json(await getDashboardStats())

      case 'students':
        if (!hasPermission(ctx.user.role, 'students.read')) throw new AppError('Forbidden')
        return NextResponse.json({
          students: await listStudents({
            q: String(body.q ?? ''),
            college: body.college ? String(body.college) : undefined,
            plan: body.plan ? String(body.plan) : undefined,
            offset: Number(body.offset ?? 0),
          }),
        })

      case 'student':
        if (!hasPermission(ctx.user.role, 'students.read')) throw new AppError('Forbidden')
        return NextResponse.json({ student: await getStudent(String(body.id)) })

      case 'suspend':
        await setStudentBlocked(ctx, String(body.studentId), true, String(body.reason ?? ''))
        return NextResponse.json({ ok: true })

      case 'reactivate':
        await setStudentBlocked(ctx, String(body.studentId), false, String(body.reason ?? ''))
        return NextResponse.json({ ok: true })

      case 'extend':
        await extendSubscription(
          ctx,
          String(body.studentId),
          Number(body.days),
          String(body.reason ?? ''),
          body.complimentary === true,
        )
        return NextResponse.json({ ok: true })

      case 'verify_payment':
        await verifyPaymentOrder(
          ctx,
          String(body.orderId),
          String(body.merchantTxnId),
          Number(body.paidAmount),
          String(body.reason ?? ''),
        )
        return NextResponse.json({ ok: true })

      case 'reject_payment':
        await rejectPaymentOrder(ctx, String(body.orderId), String(body.reason ?? ''))
        return NextResponse.json({ ok: true })

      case 'medai_pause':
        await setMedaiPaused(ctx, body.paused !== false, String(body.reason ?? 'Emergency pause'))
        return NextResponse.json({ ok: true })

      case 'audit':
        if (!hasPermission(ctx.user.role, 'system.audit')) throw new AppError('Forbidden')
        return NextResponse.json({ entries: await listAudit(Number(body.limit ?? 50)) })

      case 'publish_source': {
        const id = await publishFromSource(ctx, String(body.sourceId), {
          activate: body.activate === true,
          demo: body.demo === true,
          reason: String(body.reason ?? ''),
        })
        return NextResponse.json({ ok: true, itemId: id })
      }

      case 'publish_source_batch': {
        const ids = Array.isArray(body.sourceIds) ? body.sourceIds.map(String) : []
        const results = await publishFromSourceBatch(ctx, ids, {
          activate: body.activate === true,
          demo: body.demo === true,
          reason: String(body.reason ?? ''),
        })
        return NextResponse.json({ ok: true, results })
      }

      case 'demo_pool_assign':
        await setDemoPoolSlot(
          ctx,
          String(body.questionId),
          Number(body.slot),
          body.guestVisible === true,
          String(body.subject),
        )
        return NextResponse.json({ ok: true })

      case 'demo_pool_remove':
        await removeDemoPoolSlot(ctx, String(body.questionId))
        return NextResponse.json({ ok: true })

      case 'demo_settings':
        await patchDemoSettings(ctx, (body.value as Record<string, unknown>) ?? {})
        return NextResponse.json({ ok: true })

      case 'report_status':
        await updateQuestionReportStatus(
          ctx,
          String(body.reportId),
          String(body.status),
          String(body.resolutionNotes ?? ''),
        )
        return NextResponse.json({ ok: true })

      case 'update_question': {
        const patch = body.patch as Record<string, unknown>
        await updatePublishedItem(
          ctx,
          String(body.itemId),
          {
            stem: String(patch.stem ?? ''),
            choices: patch.choices as string[],
            answer: Number(patch.answer),
            why: String(patch.why ?? ''),
            ref: String(patch.ref ?? ''),
            active: !!patch.active,
            demo: !!patch.demo,
          },
          String(body.reason ?? ''),
        )
        return NextResponse.json({ ok: true })
      }

      default:
        throw new AppError('Unknown operation')
    }
  } catch (e) {
    const message = e instanceof AppError || e instanceof Error ? e.message : 'Failed'
    const status = message === 'Unauthorized' || message === 'Forbidden' ? 403 : 400
    return NextResponse.json({ error: message }, { status })
  }
}