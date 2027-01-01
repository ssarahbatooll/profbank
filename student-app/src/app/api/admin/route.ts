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
  createPublishedItem,
  updatePublishedItem,
  updateQuestionReportStatus,
  verifyPaymentOrder,
  rejectPaymentOrder,
} from '@/server/admin/actions'
import {
  createStudentAccount,
  resetStudentPassword,
  upgradeStudentToDrCat,
} from '@/server/admin/student-accounts'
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

      case 'create_student':
        return NextResponse.json({
          ok: true,
          student: await createStudentAccount(ctx, {
            email: String(body.email ?? ''),
            password: String(body.password ?? ''),
            fullName: String(body.fullName ?? ''),
            username: String(body.username ?? ''),
            college: String(body.college ?? ''),
            plan: String(body.plan ?? 'standard'),
          }),
        })

      case 'reset_password':
        await resetStudentPassword(ctx, String(body.studentId), String(body.password ?? ''))
        return NextResponse.json({ ok: true })

      case 'upgrade_drcat':
        await upgradeStudentToDrCat(ctx, String(body.studentId))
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

      case 'staging_proposal': {
        if (!hasPermission(ctx.user.role, 'academics.questions')) throw new AppError('Forbidden')
        const { saveStagingProposal } = await import('@/server/admin/staging-queue')
        const proposal = (body.proposal ?? {}) as Record<string, unknown>
        await saveStagingProposal(
          {
            question_id: String(body.questionId),
            version: 1,
            action: 'clinician_draft',
            status: 'proposed',
            proposed_stem: proposal.proposed_stem ? String(proposal.proposed_stem) : null,
            proposed_choices: Array.isArray(proposal.proposed_choices)
              ? proposal.proposed_choices.map(String)
              : null,
            proposed_key: proposal.proposed_key ? String(proposal.proposed_key) : null,
            proposed_explanation: proposal.proposed_explanation
              ? String(proposal.proposed_explanation)
              : null,
            proposed_reference: proposal.proposed_reference ? String(proposal.proposed_reference) : null,
            expected_content_sha256: null,
            notes: String(proposal.notes ?? body.reason ?? ''),
            auto_publish: false,
          },
          ctx.user.username,
        )
        return NextResponse.json({
          ok: true,
          message: 'Proposal saved in staging. Live questions were not changed.',
        })
      }

      case 'staging_revision':
      case 'staging_hold':
      case 'staging_quarantine':
      case 'staging_approve': {
        if (!hasPermission(ctx.user.role, 'academics.questions')) throw new AppError('Forbidden')
        const { updateStagingRecord } = await import('@/server/admin/staging-queue')
        const questionId = String(body.questionId)
        const evidence = String(body.evidence ?? '')
        if (body.op === 'staging_approve' && evidence.trim().length < 8) {
          throw new AppError('Clinical approval needs reviewer evidence.')
        }
        const review_state =
          body.op === 'staging_revision'
            ? 'revision_requested'
            : body.op === 'staging_hold'
              ? 'held'
              : body.op === 'staging_quarantine'
                ? 'quarantined'
                : 'clinically_approved'
        await updateStagingRecord(
          questionId,
          {
            review_state,
            clinical_status:
              review_state === 'clinically_approved'
                ? 'CLINICALLY_APPROVED_STAGING_ONLY'
                : 'NOT_CLINICALLY_APPROVED',
            reviewer_id: ctx.user.id,
            reviewed_at: new Date().toISOString(),
            evidence,
          },
          { actor: ctx.user.username, action: String(body.op), reason: String(body.reason ?? '') },
        )
        return NextResponse.json({
          ok: true,
          message:
            review_state === 'clinically_approved'
              ? 'Clinical approval recorded in staging. Production publish still needs owner approval.'
              : 'Staging state updated. Live questions were not changed.',
        })
      }

      case 'create_question': {
        if (ctx.user.role !== 'superadmin') throw new AppError('Forbidden')
        const patch = body.patch as Record<string, unknown>
        const itemId = await createPublishedItem(
          ctx,
          {
            subject: String(body.subject ?? ''),
            mainTopic: String(body.mainTopic ?? ''),
            subtopic: String(body.subtopic ?? ''),
            itemId: body.itemId ? String(body.itemId) : undefined,
            patch: {
              stem: String(patch.stem ?? ''),
              choices: patch.choices as string[],
              answer: patch.answer as number,
              why: String(patch.why ?? ''),
              ref: String(patch.ref ?? ''),
              active: patch.active !== false,
              demo: !!patch.demo,
            },
          },
          String(body.reason ?? ''),
        )
        return NextResponse.json({ ok: true, itemId })
      }

      case 'update_question': {
        const patch = body.patch as Record<string, unknown>
        await updatePublishedItem(
          ctx,
          String(body.itemId),
          {
            stem: String(patch.stem ?? ''),
            choices: patch.choices as string[],
            answer: patch.answer as number,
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