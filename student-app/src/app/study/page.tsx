import { ReturnToAdmin } from '@/components/admin/ReturnToAdmin'
import { StudyWorkspace } from '@/components/study/StudyWorkspace'
import { hasAdminStudyViewCookie } from '@/server/admin/context'

export default async function StudyPage() {
  const adminPreview = await hasAdminStudyViewCookie()
  return (
    <>
      {adminPreview && <ReturnToAdmin />}
      <StudyWorkspace />
    </>
  )
}