export type Plan = 'demo' | 'standard' | 'medai'

export function isPaid(_plan: Plan, _expires: string | null | undefined): boolean {
  return true
}

export function canUseMedAi(plan: Plan, _expires: string | null | undefined): boolean {
  return plan !== 'standard'
}

export function canAccessFullBank(_plan: Plan, _expires: string | null | undefined): boolean {
  return true
}

export function introPricePkr(_tier: 'standard' | 'medai', _first: boolean): number | null {
  return null
}
