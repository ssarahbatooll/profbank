import Link from 'next/link'
import { AddQuestionForm } from '@/components/admin/AddQuestionForm'
import { requireAdmin } from '@/server/admin/context'
import { redirect } from 'next/navigation'

export default async function AdminNewQuestionPage() {
  const ctx = await requireAdmin('academics.questions')
  if (ctx.user.role !== 'superadmin') redirect('/admin/questions?denied=1')

  return (
    <>
      <p className="pb-helper">
        <Link href="/admin/questions" className="pb-link">Question bank</Link>
      </p>
      <h1 className="pb-page-title">Add question</h1>
      <p className="pb-helper">
        Pick the module, topic, and subtopic, then draft with Dr Cat or write the question yourself.
        Published questions go live for students after you save.
      </p>
      <AddQuestionForm />
    </>
  )
}