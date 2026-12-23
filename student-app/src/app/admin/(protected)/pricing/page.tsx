import { requireAdmin } from '@/server/admin/context'
import { getSetting } from '@/server/admin/queries'

export default async function AdminPricingPage() {
  await requireAdmin('business.pricing')
  const pricing = await getSetting('pricing')
  return (
    <>
      <h1 className="pb-page-title">Pricing</h1>
      <section className="pb-panel">
        <p>Standard intro (PKR) · {String(pricing?.standard_intro_pkr ?? 1000)}</p>
        <p>MedAI intro (PKR) · {String(pricing?.medai_intro_pkr ?? 2500)}</p>
        <p>
          Standard renewal ·{' '}
          {String(pricing?.standard_renewal_pkr ?? 'Not configured')}
        </p>
        <p>MedAI renewal · {String(pricing?.medai_renewal_pkr ?? 'Not configured')}</p>
        <p className="pb-helper">
          Superadmin price editing UI can update <code>pb_platform_settings</code> key{' '}
          <code>pricing</code> — set renewal PKR before live checkout.
        </p>
      </section>
    </>
  )
}