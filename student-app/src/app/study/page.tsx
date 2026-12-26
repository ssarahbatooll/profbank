import { ReturnToAdmin } from '@/components/admin/ReturnToAdmin'
import { StudyWorkspace } from '@/components/study/StudyWorkspace'
import { hasAdminStudyViewCookie } from '@/server/admin/context'
import { readSessionCookie } from '@/server/session'
import { redirect } from 'next/navigation'

export default async function StudyPage() {
  const session = await readSessionCookie()
  if (!session?.sid) redirect('/')
  const adminPreview = await hasAdminStudyViewCookie()
  return (
    <>
      {adminPreview && <ReturnToAdmin />}
      <StudyWorkspace />
    </>
  )
}