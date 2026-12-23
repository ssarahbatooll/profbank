export type Plan = 'demo' | 'standard' | 'medai'

export function isPaid(plan: Plan, expires: string | null | undefined): boolean {
  if (plan === 'demo') return false
  if (!expires) return false
  return Date.parse(expires) > Date.now()
}

export function canUseMedAi(plan: Plan, expires: string | null | undefined): boolean {
  return isPaid(plan, expires) && plan === 'medai'
}

export function canAccessFullBank(plan: Plan, expires: string | null | undefined): boolean {
  return isPaid(plan, expires)
}

export function introPricePkr(tier: 'standard' | 'medai', first: boolean): number | null {
  if (!first) return null
  return tier === 'standard' ? 1000 : 2500
}