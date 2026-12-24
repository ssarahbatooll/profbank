import { getEnv } from '../env'
import { getSetting } from '../admin/queries'

export type MedaiPlatformSettings = {
  enabled?: boolean
  paused?: boolean
  global_budget_usd_micro?: number
  per_user_monthly_requests?: number
  per_user_daily_requests?: number
  max_output_tokens?: number
  demo_lifetime_requests?: number
}

const DEFAULTS: Required<
  Pick<
    MedaiPlatformSettings,
    | 'global_budget_usd_micro'
    | 'per_user_monthly_requests'
    | 'per_user_daily_requests'
    | 'max_output_tokens'
    | 'demo_lifetime_requests'
  >
> = {
  global_budget_usd_micro: 5_000_000,
  per_user_monthly_requests: 300,
  per_user_daily_requests: 50,
  max_output_tokens: 1800,
  demo_lifetime_requests: 3,
}

export async function loadMedaiSettings(): Promise<MedaiPlatformSettings & typeof DEFAULTS> {
  const raw = (await getSetting('medai')) as MedaiPlatformSettings | null
  return { ...DEFAULTS, ...raw }
}

export function medaiEnabledInEnv(): boolean {
  const env = getEnv()
  const flag = process.env.MEDAI_ENABLED
  if (flag === 'false' || flag === '0') return false
  return Boolean(env.OPENAI_API_KEY || process.env.OPENAI_KEY)
}