import { isPaid, type Plan } from '@/lib/entitlements'
import type { MedaiPlatformSettings } from './config'

export type MedaiAccess = {
  allowed: boolean
  reason?: string
  tier: 'none' | 'demo' | 'medai_paid'
  monthlyLimit: number
  dailyLimit: number
  demoLifetimeLimit: number
}

export function resolveMedaiAccess(input: {
  plan: string
  expires: string | null | undefined
  demoMedaiUsed: number
  settings: MedaiPlatformSettings & { per_user_monthly_requests: number; per_user_daily_requests: number; demo_lifetime_requests: number }
}): MedaiAccess {
  const paid = isPaid(input.plan as Plan, input.expires)
  const demoLimit = input.settings.demo_lifetime_requests ?? 3
  const monthlyLimit = input.settings.per_user_monthly_requests ?? 300
  const dailyLimit = input.settings.per_user_daily_requests ?? 50

  if (!paid) {
    const remaining = Math.max(0, demoLimit - (input.demoMedaiUsed ?? 0))
    return {
      allowed: remaining > 0,
      reason: remaining > 0 ? undefined : 'You have used your demo MedAI allowance. Upgrade for full tutoring.',
      tier: 'demo',
      monthlyLimit: 0,
      dailyLimit: demoLimit,
      demoLifetimeLimit: demoLimit,
    }
  }

  if (input.plan !== 'medai') {
    return {
      allowed: false,
      reason: 'Question-specific MedAI is included with Profbank + MedAI.',
      tier: 'none',
      monthlyLimit: 0,
      dailyLimit: 0,
      demoLifetimeLimit: 0,
    }
  }

  return {
    allowed: true,
    tier: 'medai_paid',
    monthlyLimit,
    dailyLimit,
    demoLifetimeLimit: 0,
  }
}

export async function countMedaiUsage(
  studentId: string,
  windowDays: number,
): Promise<number> {
  const { getEnv } = await import('../env')
  const env = getEnv()
  const since = new Date(Date.now() - windowDays * 86400000).toISOString()
  const r = await fetch(
    `${env.SUPABASE_URL}/rest/v1/pb_usage?student=eq.${encodeURIComponent(studentId)}&created=gt.${encodeURIComponent(since)}&select=id`,
    {
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY!,
        Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY!,
        Prefer: 'count=exact',
      },
    },
  )
  if (!r.ok) return 0
  const range = r.headers.get('content-range')
  if (range) {
    const total = range.split('/')[1]
    if (total) return Number(total) || 0
  }
  const rows = (await r.json()) as { id: string }[]
  return rows.length
}

export async function countMedaiUsageToday(studentId: string): Promise<number> {
  return countMedaiUsage(studentId, 1)
}