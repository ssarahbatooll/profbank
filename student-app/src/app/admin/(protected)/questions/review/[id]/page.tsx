import Link from 'next/link'
import { notFound } from 'next/navigation'
import { StagingReviewForm } from '@/components/admin/StagingReviewForm'
import { requireAdmin } from '@/server/admin/context'
import { adminRest } from '@/server/admin/rest'
import { loadStagingProposals, loadStagingQueue } from '@/server/admin/staging-queue'

export default async function AdminStagingReviewItemPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireAdmin('academics.questions')
  const { id } = await params
  const [queue, proposals] = await Promise.all([loadStagingQueue(), loadStagingProposals()])
  const record = queue.find((row) => row.question_id === id)
  if (!record) notFound()
  const proposal = [...proposals].reverse().find((row) => row.question_id === id) ?? null
  const liveRows = await adminRest<
    { id: string; stem: string; choices: string[]; answer: number; why: string; ref: string; active: boolean }[]
  >(`pb_items?id=eq.${encodeURIComponent(id)}&select=id,stem,choices,answer,why,ref,active&limit=1`).catch(() => [])

  return (
    <>
      <p className="pb-helper">
        <Link href="/admin/questions" className="pb-link">
          Question bank manager
        </Link>
      </p>
      <h1 className="pb-page-title">{record.question_id}</h1>
      <p className="pb-helper">
        {record.module} · {record.topic} · {record.priority.replaceAll('_', ' ')} · {record.review_state.replaceAll('_', ' ')} ·{' '}
        {record.clinical_status}
      </p>
      {liveRows[0] && (
        <p className="pb-helper">
          <Link href={`/admin/questions/${encodeURIComponent(record.question_id)}`} className="pb-link">
            Edit published question
          </Link>
        </p>
      )}
      <StagingReviewForm record={record} proposal={proposal} live={liveRows[0] ?? null} />
    </>
  )
}
