import { getEnv } from '@/server/env'
import { adminRest } from './db'
import { pkrToPaisa } from './money'
import type { OrderQuote, PlanCode } from './types'

const INTRO_PAISE: Record<PlanCode, number> = {
  standard: 100_000,
  medai: 250_000,
}

type PlanRow = { plan_code: string; amount_paisa: number }

export async function loadRegularPricePaisa(planCode: PlanCode): Promise<number | null> {
  try {
    const rows = await adminRest<PlanRow[]>(
      `pb_plan_prices?plan_code=eq.${planCode}&currency=eq.PKR&order=effective_from.desc&limit=1&select=plan_code,amount_paisa`,
    )
    if (rows[0]?.amount_paisa) return Number(rows[0].amount_paisa)
  } catch {
    /* migration 010 not applied yet */
  }
  const env = getEnv()
  const pkr =
    planCode === 'standard'
      ? Number(env.STANDARD_RENEWAL) || 0
      : Number(env.MEDAI_RENEWAL) || 0
  return pkr > 0 ? pkrToPaisa(pkr) : null
}

export async function hasPriorPaidSubscription(studentId: string): Promise<boolean> {
  const payments = await adminRest<{ receipt: string }[]>(
    `pb_payments?student=eq.${studentId}&select=receipt&limit=1`,
  )
  if (payments.length) return true
  const redemptions = await adminRest<{ id: string }[]>(
    `pb_promotion_redemptions?student_id=eq.${studentId}&select=id&limit=1`,
  )
  return redemptions.length > 0
}

async function introPromotionEligible(studentId: string, planCode: PlanCode): Promise<{
  eligible: boolean
  promotionId: string | null
  promotionCode: string | null
}> {
  if (await hasPriorPaidSubscription(studentId)) {
    return { eligible: false, promotionId: null, promotionCode: null }
  }
  try {
    const promoCode = planCode === 'standard' ? 'intro_standard' : 'intro_medai'
    const promos = await adminRest<
      { id: string; code: string; active: boolean; starts_at: string | null; ends_at: string | null }[]
    >(`pb_promotions?code=eq.${promoCode}&select=id,code,active,starts_at,ends_at&limit=1`)
    const promo = promos[0]
    if (!promo?.active) return { eligible: false, promotionId: null, promotionCode: null }
    const now = Date.now()
    if (promo.starts_at && Date.parse(promo.starts_at) > now) {
      return { eligible: false, promotionId: null, promotionCode: null }
    }
    if (promo.ends_at && Date.parse(promo.ends_at) < now) {
      return { eligible: false, promotionId: null, promotionCode: null }
    }
    const prior = await adminRest<{ id: string }[]>(
      `pb_promotion_redemptions?student_id=eq.${studentId}&promotion_id=eq.${promo.id}&select=id&limit=1`,
    )
    if (prior.length) return { eligible: false, promotionId: promo.id, promotionCode: promo.code }
    return { eligible: true, promotionId: promo.id, promotionCode: promo.code }
  } catch {
    if (await hasPriorPaidSubscription(studentId)) {
      return { eligible: false, promotionId: null, promotionCode: null }
    }
    return {
      eligible: true,
      promotionId: null,
      promotionCode: planCode === 'standard' ? 'intro_standard' : 'intro_medai',
    }
  }
}

export async function quoteOrder(studentId: string, planCode: PlanCode): Promise<OrderQuote> {
  const regular = await loadRegularPricePaisa(planCode)
  const intro = await introPromotionEligible(studentId, planCode)
  const listPricePaisa = regular ?? INTRO_PAISE[planCode]
  let amountPaisa = listPricePaisa
  let discountPaisa = 0
  let promotional = false

  if (intro.eligible) {
    amountPaisa = INTRO_PAISE[planCode]
    discountPaisa = Math.max(0, listPricePaisa - amountPaisa)
    promotional = true
  } else {
    if (!regular) {
      return {
        planCode,
        amountPaisa: 0,
        listPricePaisa,
        discountPaisa: 0,
        renewalAmountPaisa: null,
        promotional: false,
        promotionId: null,
        promotionCode: null,
        currency: 'PKR',
        checkoutAllowed: false,
        blockReason: 'Regular monthly price is not configured. Contact support.',
      }
    }
    amountPaisa = regular
  }

  return {
    planCode,
    amountPaisa,
    listPricePaisa,
    discountPaisa,
    renewalAmountPaisa: regular,
    promotional,
    promotionId: intro.promotionId,
    promotionCode: intro.promotionCode,
    currency: 'PKR',
    checkoutAllowed: amountPaisa > 0 && (promotional || regular !== null),
  }
}