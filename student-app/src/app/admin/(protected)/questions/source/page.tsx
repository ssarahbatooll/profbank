import Link from 'next/link'
import { SourceBatchPublish } from '@/components/admin/SourceBatchPublish'
import { SourcePublishButton } from '@/components/admin/SourcePublishButton'
import { requireAdmin } from '@/server/admin/context'
import { adminRest } from '@/server/admin/rest'
import { searchSourceRecords, SOURCE_SUBJECTS } from '@/server/admin/source-queries'

export default async function AdminSourceBrowserPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string
    subject?: string
    review?: string
    unpublished?: string
  }>
}) {
  await requireAdmin('academics.questions')
  const sp = await searchParams
  const term = (sp.q ?? '').trim()
  const subject = sp.subject?.trim()
  const review =
    sp.review === 'yes' ? 'yes' : sp.review === 'no' ? 'no' : ('any' as const)
  const unpublishedOnly = sp.unpublished === '1'

  const sources = await searchSourceRecords({
    q: term || undefined,
    subject: subject && SOURCE_SUBJECTS.includes(subject) ? subject : undefined,
    needsReview: review,
    unpublishedOnly,
    limit: 30,
  })

  const ids = sources.map((s) => s.source_id)
  const published = new Set<string>()
  if (ids.length) {
    const items = await adminRest<{ id: string }[]>(
      `pb_items?id=in.(${ids.map(encodeURIComponent).join(',')})&select=id`,
    )
    for (const i of items) published.add(i.id)
  }

  const unpublishIds = sources.filter((s) => !published.has(s.source_id)).map((s) => s.source_id)

  return (
    <>
      <h1 className="pb-page-title">Source archive</h1>
      <p className="pb-helper">
        Search the read-only import (<strong>5,410</strong> rows). Publishing copies into{' '}
        <code>pb_items</code> without editing the CSV.
      </p>
      <form method="get" className="pb-panel" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <input
          name="q"
          className="pb-input"
          placeholder="Source ID or stem keywords"
          defaultValue={term}
          style={{ flex: '1 1 200px' }}
        />
        <select name="subject" className="pb-input" defaultValue={subject ?? ''} style={{ flex: '0 1 160px' }}>
          <option value="">All subjects</option>
          {SOURCE_SUBJECTS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select name="review" className="pb-input" defaultValue={sp.review ?? ''} style={{ flex: '0 1 140px' }}>
          <option value="">Any review flag</option>
          <option value="no">Editorially OK</option>
          <option value="yes">Needs review</option>
        </select>
        <label className="pb-helper" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <input type="checkbox" name="unpublished" value="1" defaultChecked={unpublishedOnly} />
          Not in pb_items yet
        </label>
        <button type="submit" className="pb-button-primary">
          Search
        </button>
      </form>

      {unpublishIds.length > 0 && (
        <SourceBatchPublish sourceIds={unpublishIds.slice(0, 20)} />
      )}

      <section className="pb-panel" style={{ marginTop: 16 }}>
        {sources.map((s) => (
          <article key={s.source_id} style={{ borderBottom: '1px solid var(--pb-border)', padding: '12px 0' }}>
            <p className="pb-eyebrow">
              {s.source_id} · {s.subject} · {s.topic}
              {s.needs_review === 'yes' ? ' · needs review' : ''}
              {published.has(s.source_id) ? ' · in pb_items' : ''}
            </p>
            <p className="pb-helper" style={{ marginTop: 4 }}>
              {(s.stem ?? '').slice(0, 280)}
              {(s.stem ?? '').length > 280 ? '…' : ''}
            </p>
            <Link href={`/admin/questions/${encodeURIComponent(s.source_id)}`} className="pb-link">
              Open published editor
            </Link>
            {' · '}
            <SourcePublishButton sourceId={s.source_id} hasItem={published.has(s.source_id)} />
          </article>
        ))}
        {!sources.length && <p className="pb-helper">No matches.</p>}
      </section>
    </>
  )
}