import { canUseMedAi as paidMedAi, isPaid, type Plan } from './entitlements'

export type DemoConfig = {
  enabled?: boolean
  /** @deprecated guest demo removed — one signed-in demo only */
  guestEnabled?: boolean
  guestQuestionCount?: number
  poolSize?: number
  /** Max demo MCQs per module/subject (signed-in free tier). */
  questionsPerModule?: number
  medaiLifetimeLimit?: number
  bookmarkLimit?: number
  noteLimit?: number
  flashcardLimit?: number
  flashcardDeckLimit?: number
  plannerDays?: number
  communityAccess?: string
}

export type EffectiveEntitlements = {
  plan: 'guest' | 'demo' | Plan
  questionAccess: 'guest_sample' | 'demo_pool' | 'full'
  questionLimit: number
  medaiEnabled: boolean
  medaiLifetimeLimit: number
  medaiLifetimeUsed: number
  medaiLiveRemaining: number
  bookmarkLimit: number
  noteLimit: number
  flashcardLimit: number
  plannerDays: number
  analyticsLevel: 'basic' | 'full'
  communityAccess: 'none' | 'preview' | 'full'
  tutorMode: boolean
  timedMode: boolean
  multipleDevices: boolean
  paid: boolean
}

const DEFAULT_DEMO: DemoConfig = {
  questionsPerModule: 15,
  medaiLifetimeLimit: 3,
  bookmarkLimit: 5,
  noteLimit: 5,
  flashcardLimit: 5,
  plannerDays: 3,
}

export function resolveEntitlements(input: {
  guest: boolean
  plan: string
  expires: string | null | undefined
  demoMedaiUsed: number
  demoConfig?: DemoConfig | null
}): EffectiveEntitlements {
  const cfg = { ...DEFAULT_DEMO, ...input.demoConfig }
  const paid = isPaid(input.plan as Plan, input.expires)

  const perModule =
    cfg.questionsPerModule ?? cfg.poolSize ?? cfg.guestQuestionCount ?? 15

  if (!paid) {
    const limit = cfg.medaiLifetimeLimit ?? 5
    const used = input.demoMedaiUsed ?? 0
    return {
      plan: 'demo',
      questionAccess: 'demo_pool',
      questionLimit: perModule,
      medaiEnabled: true,
      medaiLifetimeLimit: limit,
      medaiLifetimeUsed: used,
      medaiLiveRemaining: Math.max(0, limit - used),
      bookmarkLimit: cfg.bookmarkLimit ?? 5,
      noteLimit: cfg.noteLimit ?? 5,
      flashcardLimit: cfg.flashcardLimit ?? 5,
      plannerDays: cfg.plannerDays ?? 3,
      analyticsLevel: 'basic',
      communityAccess: (cfg.communityAccess as 'preview') ?? 'preview',
      tutorMode: true,
      timedMode: true,
      multipleDevices: true,
      paid: false,
    }
  }

  const medaiPaid = paidMedAi(input.plan as Plan, input.expires)
  return {
    plan: input.plan as Plan,
    questionAccess: 'full',
    questionLimit: 1_000_000,
    medaiEnabled: medaiPaid,
    medaiLifetimeLimit: 0,
    medaiLifetimeUsed: input.demoMedaiUsed ?? 0,
    medaiLiveRemaining: medaiPaid
      ? 0
      : Math.max(0, (cfg.medaiLifetimeLimit ?? 3) - (input.demoMedaiUsed ?? 0)),
    bookmarkLimit: 1_000_000,
    noteLimit: 1_000_000,
    flashcardLimit: 1_000_000,
    plannerDays: 365,
    analyticsLevel: 'full',
    communityAccess: 'full',
    tutorMode: true,
    timedMode: true,
    multipleDevices: true,
    paid: true,
  }
}

export function uniqueDemoAttempts<T extends { answers: { id: string }[] }>(p: {
  tests: T[]
  modules?: Record<string, { latest?: Record<string, unknown> }>
}): Set<string> {
  const ids = new Set<string>()
  for (const t of p.tests) {
    for (const a of t.answers) {
      if (a.id) ids.add(a.id)
    }
  }
  for (const state of Object.values(p.modules ?? {})) {
    for (const id of Object.keys(state.latest ?? {})) ids.add(id)
  }
  return ids
}

export function uniqueDemoAttemptsInSubject<T extends { answers: { id: string }[] }>(
  p: { tests: T[]; modules?: Record<string, { latest?: Record<string, unknown> }> },
  subject: string,
  catalog: { id: string; subject: string }[],
): Set<string> {
  const poolIds = new Set(catalog.filter((q) => q.subject === subject).map((q) => q.id))
  const ids = uniqueDemoAttempts(p)
  return new Set([...ids].filter((id) => poolIds.has(id)))
}