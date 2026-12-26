import { redirect } from 'next/navigation'
import { requireAdmin } from '@/server/admin/context'

export default async function AdminStudentProfilePage() {
  await requireAdmin('students.read')
  redirect('/admin/students')
}
