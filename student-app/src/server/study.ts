import { COMMUNITY_POST_LIMIT } from '@/lib/rich-content'
import { change, check, display, fresh, sample, type Progress } from '@/lib/engine'
import { mainTopicFor, relatedProgressKeys } from '@/lib/topic-groups'
import { mergeProgress } from '@/lib/merge-progress'
import { awardMilestones } from '@/lib/study-insights'
import { createDeviceSession } from './device-sessions'
import { getEnv, supabaseConfigured } from './env'
import { isAdminEmail, isAllowedSignInEmailNow, isCommunityAdminEmail, SIGNIN_CLOSED_MESSAGE, SIGNUP_CLOSED_MESSAGE } from './private-access'

type PbUser = {
  id: string
  username: string
  email?: string | null
  full_name?: string
  college: string
  exam: string
  role: string
  blocked: boolean
  plan: string
  expires: string | null
  rev: number
  progress: Progress
  session_generation: number
  demo_medai_used?: number
  demo_onboarded?: boolean
  profile_complete?: boolean
  community_read_at?: string | null
}

async function call(
  path: string,
  data?: unknown,
  method?: string,
  token?: string,
) {
  const env = getEnv()
  const secret = env.SUPABASE_SERVICE_ROLE_KEY!
  const m = method ?? (data != null && data !== undefined ? 'POST' : 'GET')
  const r = await fetch(env.SUPABASE_URL + path, {
    method: m,
    headers: {
      apikey: secret,
      Authorization: 'Bearer ' + (token ?? secret),
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: data != null && data !== undefined && m !== 'GET' ? JSON.stringify(data) : undefined,
  })
  check(
    r.ok,
    r.status === 401 ? 'Sign in again' : 'Request failed. Check account, receipt or configuration.',
  )
  const s = await r.text()
  return s ? JSON.parse(s) : null
}

function db(path: string, data?: unknown | null, method?: string) {
  const m = method ?? (data != null && data !== undefined ? 'POST' : 'GET')
  return call('/rest/v1/pb_' + path, data ?? undefined, m)
}

const enc = encodeURIComponent

export type StudyBody = Record<string, unknown> & {
  op: string
  guest?: boolean
  progress?: Progress
  rev?: number
}

export type StudyAuth = {
  userId?: string
  token?: string
  deviceSessionId?: string | null
  user?: PbUser
}

export async function loadStudyUser(uid: string) {
  const rows = (await db(
    'users?id=eq.' +
      enc(uid) +
      '&select=id,username,email,full_name,college,exam,role,blocked,plan,expires,rev,progress,session_generation,demo_medai_used,demo_onboarded,profile_complete,community_read_at',
  )) as PbUser[]
  return rows[0] ?? null
}

async function saveMergedProgress(user: PbUser, where: string, progress: Progress) {
  let next = progress
  for (let attempt = 0; attempt < 5; attempt++) {
    const saved = (await db('users' + where + '&rev=eq.' + user.rev, {
      progress: next,
      rev: user.rev + 1,
    }, 'PATCH')) as unknown[]
    if (saved.length) {
      user.rev++
      user.progress = next
      return next
    }
    const latest = await loadStudyUser(user.id)
    check(latest, 'Account unavailable')
    const remote = latest.progress?.tests ? latest.progress : fresh()
    if (!remote.modules) remote.modules = {}
    next = mergeProgress(next, remote)
    user.rev = latest.rev
  }
  check(false, 'Could not save progress. Try again.')
  return next
}

export async function runStudy(b: StudyBody, auth: StudyAuth = {}) {
  const guest = b.guest === true
  const token = auth.token
  const deviceSessionId = auth.deviceSessionId
  const env = getEnv()

  check(!guest, 'Sign in to continue.')
  check(supabaseConfigured(), 'Configure Supabase.')

  if (b.op === 'login' || b.op === 'register') {
    const email = String(b.email).trim().toLowerCase()
    const password = b.password
    check(typeof password === 'string' && password.length >= 10, 'Use at least 10 characters.')
    if (b.op === 'register') {
      check(false, SIGNUP_CLOSED_MESSAGE)
    }
    check(await isAllowedSignInEmailNow(email), SIGNIN_CLOSED_MESSAGE)
    const u = await call('/auth/v1/token?grant_type=password', { email, password })
    return { token: u.access_token as string }
  }

  let u: PbUser | Record<string, unknown> = {
    username: 'Guest',
    role: 'student',
    plan: 'demo',
    progress: b.progress || fresh(),
    rev: 0,
  }
  let where = ''

  if (!guest) {
    const uid = auth.userId
    check(uid, 'Sign in again')
    where = '?id=eq.' + enc(uid)
    u = auth.user ?? (await loadStudyUser(uid)) ?? ({} as PbUser)
    check(u && (u as PbUser).id && !(u as PbUser).blocked, 'Account unavailable')
    if (!auth.user) check(await isAllowedSignInEmailNow((u as PbUser).email), 'Account unavailable')
    delete b.progress
    if (b.uid && String(b.uid) !== uid) {
      check(['admin', 'superadmin'].includes((u as PbUser).role) && isAdminEmail((u as PbUser).email), 'Account unavailable')
    }
  }

  const user = u as PbUser
  const paid = true
  const staff = !guest && ['admin', 'superadmin'].includes(user.role) && isAdminEmail(user.email)
  const plan = user.plan === 'standard' ? 'standard' : 'medai'
  let p: Progress = user.progress?.tests ? user.progress : fresh()
  if (!p.modules) p.modules = {}
  if (!p.highlights) p.highlights = {}
  let prefetchedCounts: Map<string, number> | null = null
  let prefetchedUnread: number | null = null

  if (b.op === 'onboard') {
    check(!guest)
    if (!user.demo_onboarded) await db('users' + where, { demo_onboarded: true }, 'PATCH')
    return { ok: true }
  }

  if (!guest && b.op === 'load') {
    if (user.profile_complete === false) {
      return {
        profileComplete: false,
        username: user.username,
        role: staff ? user.role : 'student',
        plan: user.plan === 'standard' ? 'standard' : 'medai',
        rev: user.rev,
        progress: p,
        bank: [],
        catalog: [],
      }
    }
    const { loadRelationalTests, mergeRelationalTests } = await import('./progress-relational')
    const { publishedCountsBySubject } = await import('./demo/pool')
    const { loadCommunityUnread } = await import('./community-unread')
    const [relational, stored, counts, unread] = await Promise.all([
      loadRelationalTests(user.id).catch(() => []),
      db(
        `module_progress?student_id=eq.${enc(user.id)}&select=subject,question_ids,position,latest`,
      ).catch(() => []) as Promise<
        {
          subject: string
          question_ids: string[]
          position: number
          latest: Record<string, { pick: number; ok: boolean; skipped: boolean; at: number }>
        }[]
      >,
      publishedCountsBySubject().catch(() => new Map<string, number>()),
      loadCommunityUnread(db, user.id, user.community_read_at).catch(() => 0),
    ])
    prefetchedCounts = counts
    prefetchedUnread = unread
    if (relational.length) p = mergeRelationalTests(p, relational)
    for (const row of stored) {
      if (!row.question_ids?.length && !Object.keys(row.latest ?? {}).length) continue
      p.modules![row.subject] = {
        ids: row.question_ids ?? [],
        index: row.position ?? 0,
        latest: row.latest ?? {},
        attempts: [],
      }
    }
  }

  if (b.op === 'admin') {
    check(staff)
    const offset = Math.max(0, Math.floor(+(b.offset ?? 0)))
    return {
      users: await db(
        'users?select=id,username,college,exam,role,plan,expires,blocked,rev&order=username&limit=50&offset=' +
          offset,
      ),
    }
  }

  if (b.op === 'block' || b.op === 'pay') {
    check(staff && /^[a-f0-9-]{36}$/.test(String(b.uid)))
    if (b.op === 'pay') check(false, 'Payments are closed.')
    await db('users?id=eq.' + b.uid + '&role=eq.student', { blocked: !!b.blocked }, 'PATCH')
    return { ok: true }
  }

  if (b.op === 'forum' || b.op === 'post' || b.op === 'delete' || b.op === 'pin' || b.op === 'unpin') {
    check(!guest, 'Sign in to join discussions.')
    const communityAdmin = isCommunityAdminEmail(user.email)
    if (b.op === 'post') {
      const text = typeof b.text === 'string' ? b.text.trim() : ''
      const imagePath = typeof b.imagePath === 'string' ? b.imagePath.trim() : ''
      check(text.length <= COMMUNITY_POST_LIMIT, 'Keep your post under 20,000 characters.')
      if (imagePath) {
        check(communityAdmin, 'Only the community admin can add a picture.')
        const { isOwnedCommunityImagePath } = await import('./community-media')
        check(isOwnedCommunityImagePath(user.id, imagePath), 'Could not attach that picture.')
      }
      check(text || imagePath, 'Write a message or add a picture.')
      await db('posts', {
        author: user.id,
        username: user.username,
        body: text,
        parent: b.parent || null,
        image_path: imagePath || null,
      })
    }
    if (b.op === 'delete') {
      check(/^[a-f0-9-]{36}$/.test(String(b.id)))
      const rows = (await db('posts?id=eq.' + b.id + '&select=author&limit=1')) as { author: string | null }[]
      check(rows[0], 'This post was already deleted.')
      check(staff || rows[0].author === user.id, 'You can only delete your own posts.')
      await db('posts?id=eq.' + b.id + (staff ? '' : '&author=eq.' + enc(user.id)), null, 'DELETE')
    }
    if (b.op === 'pin' || b.op === 'unpin') {
      check(communityAdmin, 'Only the community admin can pin a thread.')
      check(/^[a-f0-9-]{36}$/.test(String(b.id)))
      const rows = (await db(
        'posts?id=eq.' + enc(String(b.id)) + '&select=id,parent&limit=1',
      )) as { id: string; parent: string | null }[]
      check(rows[0] && !rows[0].parent, 'Only a discussion thread can be pinned.')
      await db('posts?id=eq.' + b.id, { pinned: b.op === 'pin' }, 'PATCH')
    }
    const { markCommunityRead } = await import('./community-unread')
    await markCommunityRead(db, user.id).catch(() => null)
    return {
      posts: ((await db('posts?select=id,author,username,body,parent,created,pinned,image_path&order=pinned.desc,created.desc&limit=100')) as { author: string | null }[])
        .map(({ author, ...post }) => ({ ...post, mine: author === user.id })),
      communityUnread: 0,
      communityAdmin,
    }
  }

  if (b.op === 'billing') {
    check(false, 'Payments are closed.')
    const { quoteOrder } = await import('@/server/billing/pricing')
    const { paisaToPkr } = await import('@/server/billing/money')
    const offers = await Promise.all(
      (['standard', 'medai'] as const).map(async (tier) => {
        const quote = await quoteOrder(user.id, tier)
        const key = tier.toUpperCase() + (quote.promotional ? '_INTRO' : '_RENEWAL')
        return {
          tier,
          first: quote.promotional,
          price: quote.checkoutAllowed ? paisaToPkr(quote.amountPaisa) : null,
          regularPrice: quote.renewalAmountPaisa ? paisaToPkr(quote.renewalAmountPaisa) : null,
          pricingLine: quote.promotional
            ? quote.renewalAmountPaisa
              ? `Pay Rs. ${paisaToPkr(quote.amountPaisa).toLocaleString()} today, then Rs. ${paisaToPkr(quote.renewalAmountPaisa).toLocaleString()}/month.`
              : null
            : quote.renewalAmountPaisa
              ? `Rs. ${paisaToPkr(quote.amountPaisa).toLocaleString()}/month`
              : null,
          checkoutAllowed: quote.checkoutAllowed,
          blockReason: quote.blockReason,
          link: (env[(key + '_URL') as keyof typeof env] as string) || '',
        }
      }),
    )
    return { offers }
  }

  const { getDemoConfig, loadDemoPoolItems, publishedCountsBySubject, demoCountsBySubject } =
    await import('./demo/pool')
  const {
    resolveEntitlements,
    uniqueDemoAttempts,
    uniqueDemoAttemptsInSubject,
  } = await import('@/lib/demo-entitlements')
  const { assertDemoMutation } = await import('./demo/limits')
  const { logDemoEvent } = await import('./demo/events')

  const demoConfig = paid ? {} : await getDemoConfig()
  if (!paid) check(demoConfig.enabled !== false, 'The demonstration is temporarily unavailable.')

  const entPreview = resolveEntitlements({
    guest: false,
    plan,
    expires: user.expires,
    demoMedaiUsed: user.demo_medai_used ?? 0,
    demoConfig,
  })
  const perModule = entPreview.questionLimit
  const poolItems = paid ? [] : await loadDemoPoolItems(perModule)
  const { loadBankForMutation, loadNeededStudyItems } = await import('./study-bank')
  const {
    loadCatalogRows,
    loadGroupedStoredModule,
    loadModuleIds,
    loadPublicQuestions,
    loadStoredModule,
    openModule,
    persistModuleProgress,
    recordModuleAttempt,
    reviewForAnswer,
  } = await import('./practice')
  const { nextEligibleIndex } = await import('@/lib/module-resume')
  const demoBank = (poolItems.length ? poolItems : sample) as typeof sample
  const moduleRead = ['module_open', 'module_goto', 'module_answer', 'module_skip', 'questions', 'review', 'answer', 'flag', 'note', 'highlight'].includes(String(b.op))
  const catalogRows =
    b.op === 'catalog'
      ? await loadCatalogRows(db, paid, demoBank as import('./study-bank').BankRow[])
      : []
  const needsFullBank = false
  let bank: typeof sample = []
  if (needsFullBank) {
    const rows = await loadNeededStudyItems(db, p, paid, demoBank as import('./study-bank').BankRow[])
    bank = rows.length ? (rows as typeof sample) : paid ? [] : demoBank
  } else if (
    b.op !== 'ai' &&
    b.op !== 'report' &&
    b.op !== 'medai_example' &&
    b.op !== 'forum' &&
    b.op !== 'post' &&
    b.op !== 'delete' &&
    b.op !== 'pin' &&
    b.op !== 'unpin' &&
    b.op !== 'billing' &&
    b.op !== 'onboard' &&
    b.op !== 'admin' &&
    b.op !== 'block' &&
    b.op !== 'pay' &&
    !['module_open', 'module_goto', 'module_answer', 'module_skip', 'questions', 'review', 'catalog'].includes(String(b.op))
  ) {
    const rows = await loadBankForMutation(db, b.op, p, b, paid, demoBank as import('./study-bank').BankRow[])
    bank = rows.length ? (rows as typeof sample) : paid ? [] : demoBank
  }

  const poolSet = paid
    ? new Set((catalogRows.length ? catalogRows : bank).map((q) => q.id))
    : new Set(demoBank.map((q) => q.id))
  const ent = resolveEntitlements({
    guest,
    plan,
    expires: user.expires,
    demoMedaiUsed: user.demo_medai_used ?? 0,
    demoConfig,
  })

  const pubCounts =
    moduleRead && paid
      ? new Map<string, number>()
      : catalogRows.length
        ? catalogRows.reduce((map, row) => map.set(row.subject, (map.get(row.subject) ?? 0) + 1), new Map<string, number>())
        : prefetchedCounts ?? await publishedCountsBySubject()
  const demoCounts = paid ? new Map<string, number>() : await demoCountsBySubject(poolItems)
  const subjectOrder = [
    'Medicine I',
    'Medicine II',
    'Obstetrics',
    'Gynaecology',
    'Paediatrics',
    'Surgery I',
    'Surgery II',
  ]
  const catalogMeta = subjectOrder.map((subject) => ({
    subject,
    publishedCount: pubCounts.get(subject) ?? 0,
    demoAvailable: demoCounts.get(subject) ?? poolItems.filter((q) => q.subject === subject).length,
    locked: !paid,
  }))

  if (b.op === 'catalog') {
    check(!guest, 'Sign in again')
    return { rev: user.rev, catalog: catalogRows, catalogMeta }
  }

  if (b.op === 'ai') {
    check(!guest, 'Sign in for Dr Cat.')
    const { runMedaiChat } = await import('./medai/run')
    const { historyForModel, loadMedaiThread, appendMedaiTurn } = await import('./medai/history')
    const saved = await loadMedaiThread(user.id, { questionId: String(b.id) }).catch(() => null)
    const result = await runMedaiChat({
      user: {
        id: user.id,
        plan: user.plan,
        expires: user.expires,
        college: user.college,
        exam: user.exam,
        demo_medai_used: user.demo_medai_used,
      },
      questionId: String(b.id),
      message: String(b.text),
      progress: p,
      history: saved ? historyForModel(saved.messages) : undefined,
    })
    await appendMedaiTurn({
      userId: user.id,
      questionId: String(b.id),
      prompt: String(b.text),
      reply: result.reply,
    }).catch(() => null)
    if (!paid) {
      user.demo_medai_used = (user.demo_medai_used ?? 0) + 1
      void logDemoEvent('demo_medai_request', { userId: user.id, meta: { used: user.demo_medai_used } })
    }
    if (!guest && !p.achievements?.reasoning) {
      await db('users' + where + '&rev=eq.' + user.rev, {
        progress: { ...p, achievements: { ...p.achievements, reasoning: Date.now() } },
        rev: user.rev + 1,
      }, 'PATCH').catch(() => null)
    }
    return {
      reply: result.reply,
      medaiRemaining: result.medaiRemaining,
      medaiMonthlyRemaining: result.medaiRemaining,
    }
  }

  if (b.op === 'report') {
    check(!guest, 'Sign in to report a question.')
    const category = String(b.category ?? 'other')
    const allowed = [
      'incorrect_answer',
      'incorrect_explanation',
      'typo',
      'missing_option',
      'missing_image',
      'outdated',
      'ambiguous',
      'technical',
      'other',
    ]
    check(allowed.includes(category) && typeof b.id === 'string' && b.id.trim())
    check(typeof b.comment === 'string' && b.comment.trim().length <= 2000)
    await db('question_reports', {
      student_id: user.id,
      question_id: String(b.id).trim(),
      category,
      comment: String(b.comment).trim(),
      status: 'new',
    })
    return { ok: true }
  }

  if (b.op === 'medai_example') {
    const qid = String(b.id)
    check(poolSet.has(qid) || paid)
    const rows = (await call(
      '/rest/v1/pb_medai_examples?question_id=eq.' + enc(String(b.id)) + '&select=title,body,category&limit=5',
    )) as { title: string; body: string; category: string }[]
    return { examples: rows }
  }

  const moduleOps = new Set(['module_open', 'module_goto', 'module_answer', 'module_skip', 'questions', 'review'])
  if (moduleOps.has(b.op)) {
    check(!guest, 'Sign in again')
    const subject = String(b.subject ?? '')
    const topic = String(b.topic ?? '').trim()
    const progressKey = topic ? `${subject}::${topic}` : subject
    let storedStamp: string | null = null
    if (!guest && (b.op === 'questions' || b.op === 'review')) {
      try {
        const stored = (await db(
          `module_progress?student_id=eq.${enc(user.id)}&select=subject,question_ids,position,latest`,
        )) as {
          subject: string
          question_ids: string[]
          position: number
          latest: Record<string, { pick: number; ok: boolean; skipped: boolean; at: number }>
        }[]
        for (const row of stored) {
          if (!row.question_ids?.length && !Object.keys(row.latest ?? {}).length) continue
          p.modules![row.subject] = {
            ids: row.question_ids ?? [],
            index: row.position ?? 0,
            latest: row.latest ?? {},
            attempts: [],
          }
        }
      } catch {
        /* table may be pending */
      }
    } else if (!guest && subject) {
      const storedPromise = topic
        ? loadGroupedStoredModule(db, user.id, progressKey, subject, mainTopicFor(subject, topic), p.modules)
        : loadStoredModule(db, user.id, progressKey)
      const idsPromise =
        b.op === 'module_answer' || b.op === 'module_skip'
          ? Promise.resolve([] as string[])
          : loadModuleIds(db, subject, paid, demoBank as import('./study-bank').BankRow[], ent.questionLimit, topic)
      const [stored] = await Promise.all([storedPromise, idsPromise])
      if (stored) {
        const { updatedAt, ...state } = stored
        storedStamp = updatedAt ?? null
        p.modules![progressKey] = state
      }
      if (topic) {
        const relatedKeys = relatedProgressKeys(subject, topic).filter((key) => key !== progressKey && !p.modules?.[key])
        const relatedRows = await Promise.all(relatedKeys.map((key) => loadStoredModule(db, user.id, key)))
        relatedRows.forEach((related, index) => {
          if (!related) return
          const { updatedAt: _stamp, ...relatedState } = related
          p.modules![relatedKeys[index]] = relatedState
        })
      }
    }
    if (b.op === 'questions' || b.op === 'review') {
      const ids = Array.isArray(b.ids) ? (b.ids as string[]) : [String(b.id ?? '')]
      const reveal = new Set<string>()
      if (b.op === 'review') {
        const timedLocked = Boolean(p.tests[0] && !p.tests[0].done && p.tests[0].until)
        check(!timedLocked, 'Review is available after the timed test ends.')
        for (const id of ids) {
          const answered =
            p.tests.some((t) => t.answers.some((a) => a.id === id)) ||
            Object.values(p.modules ?? {}).some((m) => m.latest[id])
          check(answered, 'Answer this question before reviewing it.')
          reveal.add(id)
        }
      }
      const questions = await loadPublicQuestions(
        db,
        ids,
        paid,
        demoBank as import('./study-bank').BankRow[],
        reveal,
      )
      return {
        rev: user.rev,
        questions,
        review: b.op === 'review' ? questions[0] ?? null : undefined,
      }
    }
    const existing = p.modules?.[progressKey]
    const state =
      (b.op === 'module_answer' || b.op === 'module_skip') && existing?.ids?.length
        ? existing
        : await openModule({
            db,
            progress: p,
            subject,
            topic,
            progressKey,
            paid,
            demoPool: demoBank as import('./study-bank').BankRow[],
            demoLimit: ent.questionLimit,
            restart: b.restart === true,
            index: b.op === 'module_goto' ? Number(b.index) : undefined,
          })
    let gradedRow: import('./study-bank').BankRow | undefined
    if (b.op === 'module_answer' || b.op === 'module_skip') {
      const id = String(b.id ?? state.ids[state.index])
      check(state.ids[state.index] === id || state.ids.includes(id), 'Question changed. Refresh.')
      const mutationId = typeof b.mutationId === 'string' ? b.mutationId : ''
      const prior = mutationId
        ? state.attempts.find((attempt) => attempt.mutationId === mutationId)
        : undefined
      if (prior) {
        /* idempotent retry */
      } else if (b.op === 'module_answer' && mutationId && state.latest[id] && state.attempts.at(-1)?.id === id && state.attempts.at(-1)?.pick === Number(b.pick)) {
        /* duplicate submit of the same recorded answer */
      } else {
        const rows = await loadBankForMutation(
          db,
          'answer',
          p,
          { id },
          paid,
          demoBank as import('./study-bank').BankRow[],
        )
        const q = rows[0]
        gradedRow = q
        if (!q || q.active === false) {
          const published = new Set(
            await loadModuleIds(db, subject, paid, demoBank as import('./study-bank').BankRow[], ent.questionLimit, topic),
          )
          state.index = nextEligibleIndex(state.ids, state.index, published, state.latest)
        } else {
          const pick = b.op === 'module_skip' ? -1 : Number(b.pick)
          check(Number.isInteger(pick) && pick >= -1 && pick < q.choices.length)
          if (!paid) {
            const attempted = uniqueDemoAttempts(p).size
            const already = Boolean(state.latest[id])
            check(already || attempted < ent.questionLimit, 'You have used all demo questions in this module.')
          }
          recordModuleAttempt(state, id, pick, pick === q.answer, mutationId || undefined)
        }
      }
    }
    if (!guest) {
      if (b.op === 'module_answer' || b.op === 'module_skip') {
        await persistModuleProgress(user.id, progressKey, state, true, storedStamp)
      } else if (b.restart === true) {
        await persistModuleProgress(user.id, progressKey, state, true, storedStamp, true)
        for (const key of relatedProgressKeys(subject, topic)) {
          if (key === progressKey) continue
          const related = p.modules?.[key]
          if (related) await persistModuleProgress(user.id, key, related, true, null, true)
        }
      } else {
        void persistModuleProgress(user.id, progressKey, state, false, storedStamp)
      }
    }
    const currentId = state.ids[state.index]
    const nearby =
      b.op === 'module_answer' || b.op === 'module_skip'
        ? [currentId].filter(Boolean)
        : state.ids.slice(Math.max(0, state.index - 1), state.index + 5)
    const reveal = new Set(
      nearby.filter((id) => state.latest[id]),
    )
    const questions =
      (b.op === 'module_answer' || b.op === 'module_skip') && currentId
        ? []
        : await loadPublicQuestions(
            db,
            nearby,
            paid,
            demoBank as import('./study-bank').BankRow[],
            reveal,
          )
    let current = questions.find((q) => q.id === currentId) ?? null
    let review = null as ReturnType<typeof reviewForAnswer>
    if ((b.op === 'module_answer' || b.op === 'module_skip') && currentId && state.latest[currentId]) {
      const graded =
        gradedRow ??
        (
          await loadBankForMutation(db, 'answer', p, { id: currentId }, paid, demoBank as import('./study-bank').BankRow[])
        )[0]
      review = reviewForAnswer(graded, false)
      current = graded
        ? { ...graded, answer: graded.answer, why: graded.why, ref: graded.ref }
        : current
    } else if (current && state.latest[current.id]) {
      review =
        current.answer !== undefined
          ? reviewForAnswer(current as import('./study-bank').BankRow, false)
          : reviewForAnswer(
              (await loadBankForMutation(db, 'answer', p, { id: current.id }, paid, demoBank as import('./study-bank').BankRow[]))[0],
              false,
            )
    }
    return {
      rev: user.rev,
      progress: p,
      module: { subject, topic, ...state },
      question: current ? (review && current.id === review.id ? { ...current, ...review } : current) : null,
      questions,
      review,
      unavailable: !current,
      attempt: current && state.latest[current.id]
        ? { mutationId: b.mutationId ?? null, id: current.id, ...state.latest[current.id] }
        : null,
    }
  }

  if (b.op !== 'load') {
    check(!guest, 'Sign in again')
    if (!paid && b.op === 'start') {
      const subject = b.subject ? String(b.subject) : ''
      const catalogForSubject = bank
        .filter((q) => !subject || q.subject === subject)
        .map(({ id, subject: s }) => ({ id, subject: s }))
      const attempted = subject
        ? uniqueDemoAttemptsInSubject(p, subject, catalogForSubject).size
        : uniqueDemoAttempts(p).size
      const remaining = Math.max(0, ent.questionLimit - attempted)
      check(remaining > 0, 'You have used all demo questions in this module.')
      const n = Math.max(1, Math.min(ent.questionLimit, Number(b.count) || 5))
      b.count = Math.min(n, remaining)
    }
    if (b.op === 'start') {
      const bookTotal = b.bookCounts && typeof b.bookCounts === 'object'
        ? Object.values(b.bookCounts as Record<string, unknown>).reduce((sum: number, value) => sum + Math.max(0, Number(value) || 0), 0)
        : 0
      const topicTotal = b.topicCounts && typeof b.topicCounts === 'object'
        ? Object.values(b.topicCounts as Record<string, unknown>).reduce((sum: number, value) => sum + Math.max(0, Number(value) || 0), 0)
        : 0
      const requested = bookTotal || topicTotal || Number(b.count) || 0
      b.maxCount = paid ? Math.max(1, Math.min(200, requested || 200)) : ent.questionLimit
      if (paid && (!b.count || b.count === 'all') && !bookTotal && !topicTotal) b.count = 200
      if (requested) b.count = Math.min(200, requested)
    }
    assertDemoMutation(ent, b.op as string, p, b as Record<string, unknown>)
    const activeBefore = p.tests[0]
    if (
      b.op === 'answer' &&
      activeBefore?.sessionId &&
      activeBefore.until
    ) {
      const { getTestSessionDeadlineMs, serverTimeExpired } = await import('./progress-relational')
      const deadlineMs = await getTestSessionDeadlineMs(activeBefore.sessionId)
      check(!serverTimeExpired(deadlineMs ?? activeBefore.until), 'Time expired. End the test.')
    }
    change(p, b, bank.length ? bank : demoBank)
    if (!guest) {
      const { createTestSession, recordTestAnswer, completeTestSession } = await import(
        './progress-relational'
      )
      const active = p.tests[0]
      if (b.op === 'start' && active) {
        const sid = await createTestSession(
          user.id,
          b.timed ? 'timed' : 'tutor',
          active.ids.length,
          b.subject ? String(b.subject) : null,
          active.until ? new Date(active.until).toISOString() : null,
        )
        if (sid) active.sessionId = sid
      }
      if (b.op === 'answer' && active?.sessionId && b.mutationId) {
        const ans = active.answers[active.answers.length - 1]
        if (ans) {
          await recordTestAnswer({
            sessionId: active.sessionId,
            mutationId: String(b.mutationId),
            itemId: ans.id,
            position: active.answers.length - 1,
            pick: ans.pick,
            isCorrect: ans.ok,
          })
        }
        if (active.done) await completeTestSession(active.sessionId)
      }
      if (b.op === 'finish' && active?.sessionId) {
        await completeTestSession(active.sessionId)
      }
    }
    if (!guest && !paid && b.op === 'answer') {
      const attempted = uniqueDemoAttempts(p).size
      if (attempted >= ent.questionLimit) {
        void logDemoEvent('demo_questions_completed', { userId: user.id })
      }
    }
    if (!guest) {
      awardMilestones(p, bank, paid)
      p = await saveMergedProgress(user, where, p)
    }
  }

  const shown = display(p, bank)
  const entOut = resolveEntitlements({
    guest,
    plan,
    expires: user.expires,
    demoMedaiUsed: user.demo_medai_used ?? 0,
    demoConfig,
  })
  const medaiMonthlyRemaining: number | undefined = undefined
  const out: Record<string, unknown> = {
    username: user.username,
    email: user.email ?? undefined,
    fullName: user.full_name,
    college: user.college,
    expires: user.expires,
    role: staff ? user.role : 'student',
    exam: user.exam,
    plan,
    rev: user.rev,
    progress: p,
    entitlements: entOut,
    catalogMeta,
    demoOnboarded: user.demo_onboarded ?? false,
    profileComplete: user.profile_complete !== false,
    medaiMonthlyRemaining,
    demoAttempted: uniqueDemoAttempts(p).size,
    catalogCount: catalogMeta.reduce((sum, row) => sum + (paid ? row.publishedCount : row.demoAvailable ?? 0), 0),
    communityUnread: 0,
    communityAdmin: !guest && isCommunityAdminEmail(user.email),
  }
  if (!guest && b.op === 'load') {
    if (prefetchedUnread != null) out.communityUnread = prefetchedUnread
    else {
      const { loadCommunityUnread } = await import('./community-unread')
      out.communityUnread = await loadCommunityUnread(db, user.id, user.community_read_at).catch(() => 0)
    }
  }
  if (needsFullBank || b.op === 'start' || b.op === 'answer' || b.op === 'finish' || b.op === 'flag' || b.op === 'note' || b.op === 'highlight') {
    const slice = shown.filter((q) => poolSet.has(q.id) || p.flags.includes(q.id) || p.notes[q.id])
    out.bank = b.op === 'start' ? slice.filter((q) => q.id === p.tests[0]?.ids[0]) : slice
  }
  if (b.op === 'flag' || b.op === 'note' || b.op === 'highlight') {
    try {
      const stored = (await db(
        `module_progress?student_id=eq.${enc(user.id)}&select=subject,question_ids,position,latest`,
      )) as {
        subject: string
        question_ids: string[]
        position: number
        latest: Record<string, { pick: number; ok: boolean; skipped: boolean; at: number }>
      }[]
      if (!p.modules) p.modules = {}
      for (const row of stored) {
        if (!row.question_ids?.length && !Object.keys(row.latest ?? {}).length) continue
        p.modules[row.subject] = {
          ids: row.question_ids ?? [],
          index: row.position ?? 0,
          latest: row.latest ?? {},
          attempts: p.modules[row.subject]?.attempts ?? [],
        }
      }
    } catch {
      /* table may be pending */
    }
    out.progress = p
  }
  if (b.op === 'start' && p.tests[0]) {
    const firstId = p.tests[0].ids[0]
    const first = shown.find((q) => q.id === firstId)
    if (first) out.question = first
  }
  if (b.op === 'answer') {
    const active = p.tests[0]
    const last = active?.answers.at(-1)
    const timedLocked = Boolean(active?.until && !active.done)
    const row = last ? bank.find((q) => q.id === last.id) : undefined
    out.attempt = last
      ? { mutationId: b.mutationId ?? null, id: last.id, pick: last.pick, ok: last.ok, at: last.at }
      : null
    out.review = last ? reviewForAnswer(row, timedLocked) : null
    out.progress = p
    const nextId = active && !active.done ? active.ids[active.answers.length] : null
    if (nextId) {
      const nextRows = await loadPublicQuestions(
        db,
        [nextId],
        paid,
        demoBank as import('./study-bank').BankRow[],
        new Set(),
      )
      out.nextQuestion = nextRows[0] ?? null
    }
    if (out.review) {
      const existing = Array.isArray(out.bank) ? (out.bank as typeof shown) : []
      out.bank = [...existing.filter((q) => q.id !== last!.id), { ...row!, ...out.review }]
    }
  }
  if (b.op === 'load' && p.tests[0]?.sessionId && p.tests[0].until && !p.tests[0].done) {
    const { getTestSessionDeadlineMs } = await import('./progress-relational')
    const deadlineMs = await getTestSessionDeadlineMs(p.tests[0].sessionId!)
    if (deadlineMs) out.serverDeadlineMs = deadlineMs
  }
  return out
}

export async function startUserSession(userId: string, userAgent?: string | null) {
  return createDeviceSession(userId, userAgent)
}