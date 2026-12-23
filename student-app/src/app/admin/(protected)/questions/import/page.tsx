import Link from 'next/link'
import { requireAdmin } from '@/server/admin/context'

export default async function AdminImportPage() {
  await requireAdmin('academics.import')
  return (
    <>
      <h1 className="pb-page-title">Import questions</h1>
      <section className="pb-panel">
        <p>
          Master file (read-only): <code>editorial/private/medbank_questions.csv</code>
        </p>
        <ol className="pb-helper">
          <li>Validate: <code>npm run db:validate-csv</code></li>
          <li>Run migrations <code>001</code>–<code>004</code> on Supabase</li>
          <li>Import source: <code>npm run db:import-source</code></li>
          <li>Reconcile counts: <code>npm run db:reconcile</code></li>
          <li>
            Browse &amp; publish:{' '}
            <Link href="/admin/questions/source" className="pb-link">
              Source archive
            </Link>
          </li>
          <li>Publish approved IDs via <code>pb_items</code> / editorial workflow</li>
        </ol>
        <p className="pb-helper">Import failures and batch status appear in audit log after automated jobs run.</p>
      </section>
    </>
  )
}