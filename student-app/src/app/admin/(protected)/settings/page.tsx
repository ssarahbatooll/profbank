import { requireAdmin } from '@/server/admin/context'
import { getSetting } from '@/server/admin/queries'

export default async function AdminSettingsPage() {
  await requireAdmin('system.settings')
  const medai = await getSetting('medai')
  return (
    <>
      <h1 className="pb-page-title">Platform settings</h1>
      <section className="pb-panel">
        <h2 className="pb-auth-title">Dr Cat</h2>
        <pre className="pb-helper" style={{ whiteSpace: 'pre-wrap' }}>
          {JSON.stringify(medai, null, 2)}
        </pre>
      </section>
    </>
  )
}