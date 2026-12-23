import Link from 'next/link'
import { SourcePublishButton } from '@/components/admin/SourcePublishButton'
import { requireAdmin } from '@/server/admin/context'
import { adminRest } from '@/server/admin/rest'

export default async function AdminSourceBrowserPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}) {
  await requireAdmin('academics.questions')
  const { q } = await searchParams
  const term = (q ?? '').trim()

  let sources: {
    source_id: string
    subject: string | null
    topic: string | null
    stem: string | null
    needs_review: string | null
  }[] = []

  if (term) {
    if (/^[A-Za-z0-9_-]{4,}$/.test(term)) {
      sources = await adminRest(
        `pb_source_records?source_id=eq.${encodeURIComponent(term)}&select=source_id,subject,topic,stem,needs_review&limit=20`,
      )
    }
    if (!sources.length) {
      const safe = term.replace(/[%_*]/g, '').slice(0, 80)
      sources = await adminRest(
        `pb_source_records?stem=ilike.%25${encodeURIComponent(safe)}%25&select=source_id,subject,topic,stem,needs_review&order=source_id&limit=25`,
      )
    }
  } else {
    sources = await adminRest(
      'pb_source_records?select=source_id,subject,topic,stem,needs_review&order=source_id&limit=30',
    )
  }

  const ids = sources.map((s) => s.source_id)
  const published = new Set<string>()
  if (ids.length) {
    const items = await adminRest<{ id: string }[]>(
      `pb_items?id=in.(${ids.map(encodeURIComponent).join(',')})&select=id`,
    )
    for (const i of items) published.add(i.id)
  }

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
          style={{ flex: '1 1 240px' }}
        />
        <button type="submit" className="pb-button-primary">
          Search
        </button>
      </form>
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