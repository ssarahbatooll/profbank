import { AppError } from '@/lib/engine'
import { getEnv } from '../env'

export async function assertMedaiQuestionAccess(input: {
  userId: string
  questionId: string
  plan: string
  expires: string | null
}) {
  const env = getEnv()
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

  if (!item.active) throw new AppError('This question is not in the published bank.')
}