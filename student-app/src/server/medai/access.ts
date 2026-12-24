import { AppError } from '@/lib/engine'
import { isPaid, type Plan } from '@/lib/entitlements'
import { getEnv } from '../env'

export async function assertMedaiQuestionAccess(input: {
  userId: string
  questionId: string
  plan: string
  expires: string | null
}) {
  const env = getEnv()
  const paid = isPaid(input.plan as Plan, input.expires)
  const itemRes = await fetch(
    `${env.SUPABASE_URL}/rest/v1/pb_items?id=eq.${encodeURIComponent(input.questionId)}&select=id,active,demo&limit=1`,
    {
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY!,
        Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY!,
      },
    },
  )
  if (!itemRes.ok) throw new AppError('Question not found.')
  const items = (await itemRes.json()) as { id: string; active?: boolean; demo?: boolean }[]
  const item = items[0]
  if (!item) throw new AppError('Question not found.')

  if (paid) {
    if (!item.active) throw new AppError('This question is not in the published bank.')
    return
  }

  const poolRes = await fetch(
    `${env.SUPABASE_URL}/rest/v1/pb_demo_pool?active=eq.true&question_id=eq.${encodeURIComponent(input.questionId)}&select=question_id&limit=1`,
    {
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY!,
        Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY!,
      },
    },
  )
  if (!poolRes.ok) throw new AppError('Demo access check failed.')
  const pool = (await poolRes.json()) as { question_id: string }[]
  if (!pool.length) throw new AppError('This question is outside your demo allowance.')
}