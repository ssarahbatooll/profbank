import { ReturnToAdmin } from '@/components/admin/ReturnToAdmin'
import { StudyApp } from '@/components/StudyApp'
import { hasAdminStudyViewCookie } from '@/server/admin/context'

export default async function StudyPage() {
  const adminPreview = await hasAdminStudyViewCookie()
  return (
    <>
      {adminPreview && <ReturnToAdmin />}
      <StudyApp guest={false} />
    </>
  )
}