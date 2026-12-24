import { expect, test, type Page } from '@playwright/test'
import { change, display, fresh, sample } from '../src/lib/engine'
import { resolveEntitlements } from '../src/lib/demo-entitlements'
import { awardMilestones } from '../src/lib/study-insights'

async function fixture(page: Page, options: { remaining?: number; expired?: boolean; authenticated?: boolean } = {}) {
  const progress = fresh()
  const bank = Array.from({ length: 12 }, (_, i) => {
    const q = sample[i % sample.length]
    return { ...q, id: `test-${i}`, subject: 'Medicine I', topic: 'Clinical reasoning and population medicine',
      stem: `${q.stem}\n\n${'Consider the information in the vignette and choose the best available option. '.repeat(4)}`,
      why: `${q.why}\n\n${'In this exercise, compare each option against the details in the question. '.repeat(8)}` }
  })
  let remaining = options.remaining ?? 5
  let onboarded = false
  let failAnswer = false
  let failLoad = false
  let rev = 0
  const authData = { token: 'browser-test-fixture', redirectTo: '/onboarding' }
  if (options.authenticated !== false) await page.addInitScript(() => sessionStorage.setItem('pb', 'browser-test-fixture'))
  await page.route('**/api/auth/sign-up', (route) => route.fulfill({ json: authData }))
  await page.route('**/api/auth/session', (route) =>
    route.fulfill({ json: { ok: true, accessToken: 'browser-test-fixture' } }),
  )
  await page.route('**/api/auth/devices', (route) => route.fulfill({ json: { devices: [] } }))
  await page.route('**/api/payments/create-order', (route) => route.fulfill({ json: { sandbox: true } }))
  await page.route('**/api/billing/checkout', (route) =>
    route.fulfill({
      json: {
        checkout: {
          orderId: '00000000-0000-0000-0000-000000000001',
          orderReference: 'PB-TEST-0001',
          planCode: 'standard',
          amountPaisa: 100_000,
          renewalAmountPaisa: 150_000,
          promotional: true,
          providerCode: 'manual',
          checkoutUrl: null,
          paymentInstructions: { instructions: 'Use the test fixture merchant instructions.' },
        },
        paymentMethods: [{ code: 'manual_bank', display_name: 'Bank transfer' }],
      },
    }),
  )
  await page.route('**/api/study', async (route) => {
    const body = route.request().postDataJSON()
    if (body.op === 'onboard') { onboarded = true; return route.fulfill({ json: { ok: true } }) }
    if (body.op === 'load' && failLoad) { failLoad = false; return route.abort() }
    if (body.op === 'answer' && failAnswer) { failAnswer = false; return route.abort() }
    if (body.op === 'forum') return route.fulfill({ json: { posts: [] } })
    if (body.op === 'billing') {
      return route.fulfill({
        json: {
          offers: [
            { tier: 'standard', first: true, price: 1000, checkoutAllowed: true, link: '' },
            { tier: 'medai', first: true, price: 2500, checkoutAllowed: true, link: '' },
          ],
        },
      })
    }
    if (body.op === 'ai') {
      remaining--
      return route.fulfill({ json: { reply: '### Takeaway\nUse the study design to identify the comparison.\n\n- Pick one definition.\n- Check the question context.\n\n| Review | Reminder |\n| --- | --- |\n| Study design | Look at how the groups were selected. |', medaiRemaining: remaining } })
    }
    if (String(body.op).startsWith('module_')) {
      progress.modules = progress.modules ?? {}
      const subject = String(body.subject ?? 'Medicine I')
      const ids = bank.filter((q) => q.subject === subject).map((q) => q.id)
      const current = progress.modules[subject] ?? { ids, index: 0, latest: {}, attempts: [] }
      current.ids = ids
      if (body.op === 'module_goto') current.index = Math.max(0, Math.min(ids.length - 1, Number(body.index) || 0))
      if (body.op === 'module_answer' || body.op === 'module_skip') {
        const id = String(body.id ?? ids[current.index])
        const pick = body.op === 'module_skip' ? -1 : Number(body.pick)
        const q = bank.find((item) => item.id === id)!
        const status = { pick, ok: pick === q.answer, skipped: pick < 0, at: Date.now() }
        current.latest[id] = status
        current.attempts.push({ id, ...status })
      }
      progress.modules[subject] = current
      awardMilestones(progress, bank, false)
      rev++
      const q = bank.find((item) => item.id === ids[current.index])!
      const latest = current.latest[q.id]
      const revealed = latest ? { ...q } : (({ answer, why, ref, ...rest }) => rest)(q)
      return route.fulfill({
        json: {
          username: 'student', role: 'student', plan: 'demo', progress, rev,
          entitlements: resolveEntitlements({ guest: false, plan: 'demo', expires: null, demoMedaiUsed: 5 - remaining }),
          module: { subject, ...current },
          question: revealed,
          review: latest ? q : null,
          attempt: latest ? { id: q.id, ...latest } : null,
        },
      })
    }
    if (body.op !== 'load') {
      change(progress, body, bank)
      awardMilestones(progress, bank, false)
      rev++
    }
    const entitlements = resolveEntitlements({ guest: false, plan: 'demo', expires: null, demoMedaiUsed: 5 - remaining })
    return route.fulfill({ json: {
      username: 'student', fullName: 'Sarah-Alexandra-Catherine-Wellington-Batool', college: 'DIMC', exam: '2030-07-14',
      role: 'student', plan: 'demo', expires: options.expired ? '2021-12-01T04:00:00Z' : null,
      progress, rev, entitlements, demoOnboarded: onboarded,
      bank: display(progress, bank), catalog: bank.map(({ id, subject, topic }) => ({ id, subject, topic })),
      demoAttempted: new Set(progress.tests.flatMap((t) => t.answers.filter((a) => a.pick >= 0).map((a) => a.id))).size,
    } })
  })
  return {
    progress, bank,
    failAnswer: () => { failAnswer = true },
    failLoad: () => { failLoad = true },
  }
}

async function nav(page: Page, name: string) {
  const menu = page.getByRole('navigation', { name: 'Study navigation' })
  await expect(menu).toBeVisible()
  const aliases: Record<string, string[]> = {
    Progress: ['Progress', 'Achievements'],
    Achievements: ['Achievements', 'Progress'],
    Saved: ['Saved', 'Bookmarks'],
    Bookmarks: ['Bookmarks', 'Saved'],
  }
  const names = aliases[name] ?? [name]
  if (name === 'Plans') {
    const more = page.getByRole('button', { name: 'More', exact: true })
    if (await more.isVisible()) await more.click()
  }
  let item = menu.getByRole('button', { name: names[0], exact: true })
  for (const candidate of names) {
    const next = menu.getByRole('button', { name: candidate, exact: true })
    if (await next.isVisible()) { item = next; break }
  }
  if (!(await item.isVisible())) {
    const more = page.getByRole('button', { name: 'More', exact: true })
    if (await more.isVisible()) await more.click()
    item = page.getByRole('button', { name, exact: true })
  }
  await item.click()
}

async function assertNoOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width)
}

for (const width of [1440, 390]) test(`registration through revision at ${width}px`, async ({ page }, info) => {
  await page.setViewportSize({ width, height: 900 })
  const f = await fixture(page, { authenticated: false })
  await page.goto('/register')
  await page.getByLabel('Full name').fill('Sarah Alexandra')
  await page.getByLabel('Email').fill('student@example.test')
  await page.getByLabel('Password', { exact: true }).fill('example-password')
  await page.getByLabel('Confirm password').fill('example-password')
  await page.getByLabel('College').selectOption('DMC')
  await page.getByLabel('Expected exam date').fill('2030-07-14')
  await page.getByRole('button', { name: 'Create my account' }).click()
  await expect(page.getByRole('heading', { name: /welcome to profbank, sarah/i })).toBeVisible()
  await page.screenshot({ path: info.outputPath('welcome.png') })
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await expect(page.getByRole('heading', { name: /good (morning|afternoon|evening)/i })).toBeVisible()
  await assertNoOverflow(page)
  await page.screenshot({ path: info.outputPath('home.png'), fullPage: true })
  await page.getByRole('button', { name: 'Create a test' }).click()
  await page.getByRole('button', { name: 'Create a custom test' }).click()
  await page.getByRole('checkbox', { name: 'Medicine I' }).check()
  await expect(page.getByLabel('Topic').getByRole('option')).toHaveCount(2)
  await page.getByLabel('Number of questions').fill('2')
  await page.getByRole('button', { name: 'Begin test' }).click()
  await expect(page.getByRole('heading', { name: 'Question 1 of 2' })).toBeVisible()
  await assertNoOverflow(page)
  await page.screenshot({ path: info.outputPath('question.png'), fullPage: true })
  await page.getByRole('radio').nth(f.bank.find((q) => q.id === f.progress.tests[0].ids[0])!.answer).check()
  f.failAnswer()
  await page.getByRole('button', { name: 'Submit answer' }).click()
  await expect(page.locator('main').getByRole('alert')).toContainText('connection was interrupted')
  await page.getByRole('button', { name: 'Submit answer' }).click()
  await expect(page.getByRole('heading', { name: 'Correct answer' })).toBeVisible()
  await page.getByRole('button', { name: 'Bookmark', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Bookmark', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await page.getByText('Save a revision note', { exact: true }).click()
  await page.getByLabel('Your note').fill('Compare the groups before choosing the study design.')
  await page.getByRole('button', { name: 'Save note', exact: true }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Note saved' })).toBeVisible()
  await page.getByRole('button', { name: 'Next question' }).click()
  await page.getByRole('radio').nth((f.bank.find((q) => q.id === f.progress.tests[0].ids[1])!.answer + 1) % 3).check()
  await page.getByRole('button', { name: 'Submit answer' }).click()
  await expect(page.getByRole('heading', { name: /not quite/i })).toBeVisible()
  await page.screenshot({ path: info.outputPath('feedback.png'), fullPage: true })
  await page.getByRole('button', { name: 'Need MedAI help?' }).click()
  const panel = page.getByRole('dialog', { name: 'MedAI' })
  await panel.getByRole('button', { name: 'What clue did I miss?' }).click()
  await panel.getByRole('button', { name: 'Ask MedAI', exact: true }).click()
  await expect(panel.getByText('4 free requests remaining')).toBeVisible()
  await expect(panel.getByRole('heading', { name: 'Takeaway' })).toBeVisible()
  await expect(panel.getByRole('table')).toBeVisible()
  await page.screenshot({ path: info.outputPath('medai.png') })
  await page.keyboard.press('Escape')
  await expect(panel).not.toBeVisible()
  await expect(page.getByRole('button', { name: 'Need MedAI help?' })).toBeFocused()
  await page.getByRole('button', { name: 'See results' }).click()
  await expect(page.getByText('1 of 2 correct')).toBeVisible()
  await page.getByRole('button', { name: 'Show incorrect only' }).click()
  await expect(page.getByRole('heading', { name: /not quite/i })).toHaveCount(1)
  await expect(page.getByRole('heading', { name: 'Correct answer' })).toHaveCount(0)
  await nav(page, 'Flashcards')
  await page.getByRole('button', { name: 'Create flashcard' }).click()
  await page.getByLabel('Front').fill('What defines a cohort?')
  await page.getByLabel('Back').fill('A group sharing an exposure or characteristic.')
  await page.getByRole('button', { name: 'Save flashcard' }).click()
  await expect(page.getByRole('heading', { name: 'What defines a cohort?' })).toBeVisible()
  await nav(page, 'Notebook')
  await expect(page.getByLabel('Your note')).toHaveValue('Compare the groups before choosing the study design.')
  await nav(page, 'Bookmarks')
  await expect(page.getByRole('button', { name: 'Practice bookmarks' })).toBeVisible()
  await nav(page, 'Planner')
  await page.getByRole('button', { name: 'Add study task' }).click()
  await page.getByLabel('Study task', { exact: true }).fill('Review epidemiology')
  await page.getByRole('button', { name: 'Save task' }).click()
  await page.getByRole('button', { name: 'Complete', exact: true }).click()
  await expect(page.getByText(/today’s study plan is complete/i)).toBeVisible()
  await nav(page, 'Progress')
  await expect(page.getByLabel('Answer accuracy: 50%')).toBeVisible()
  await expect(page.getByText(/1 day current streak/)).toBeVisible()
  await page.screenshot({ path: info.outputPath('performance.png'), fullPage: true })
  await nav(page, 'Plans')
  await page.getByRole('link', { name: 'Subscribe' }).first().click()
  await expect(page).toHaveURL(/\/checkout/)
  await expect(page.getByRole('heading', { name: 'Review order' })).toBeVisible({ timeout: 20_000 })
})

test('width matrix: real browser layout and controls', async ({ page }, info) => {
  await fixture(page, { remaining: 0, expired: true })
  await page.goto('/study')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  for (const width of [320, 360, 375, 390, 412, 430, 768, 1024, 1280, 1366, 1440, 1920]) {
    await page.setViewportSize({ width, height: 820 })
    await nav(page, 'Home')
    await assertNoOverflow(page)
    await nav(page, 'Practice')
    await page.getByRole('button', { name: 'Create a custom test' }).click()
    await page.getByRole('button', { name: 'Begin test' }).scrollIntoViewIfNeeded()
    await expect(page.getByRole('button', { name: 'Begin test' })).toBeVisible()
    await assertNoOverflow(page)
  }
  await page.setViewportSize({ width: 430, height: 340 })
  await nav(page, 'Plans')
  await expect(page.getByText(/previous access ended/i)).toBeVisible()
  await assertNoOverflow(page)
  await page.screenshot({ path: info.outputPath('landscape.png'), fullPage: true })
  await page.setViewportSize({ width: 320, height: 720 })
  for (const url of ['/', '/register', '/pricing', '/demo', '/admin/login']) {
    await page.goto(url)
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
    await assertNoOverflow(page)
    await page.screenshot({ path: info.outputPath(`public-${url.slice(1).replace('/', '-') || 'login'}.png`), fullPage: true })
  }
})

test('timed finish, substantive results, reduced motion and once-only celebrations', async ({ page }, info) => {
  const f = await fixture(page, { remaining: 0 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/study')
  await nav(page, 'Practice')
  await page.getByRole('button', { name: 'Create a custom test' }).click()
  await page.getByRole('radio', { name: /timed/i }).check()
  await page.getByLabel('Number of questions').fill('10')
  await page.getByRole('button', { name: 'Begin test' }).click()
  for (let position = 0; position < 10; position++) {
    await expect(page.getByRole('heading', { name: `Question ${position + 1} of 10` })).toBeVisible()
    await expect(page.getByRole('timer')).toBeVisible()
    const id = f.progress.tests[0].ids[position]
    await page.getByRole('radio').nth(f.bank.find((q) => q.id === id)!.answer).check()
    await page.getByRole('button', { name: 'Submit answer' }).click()
  }
  await expect(page.getByRole('heading', { name: 'A perfect round!' })).toBeVisible()
  await expect(page.locator('.pb-confetti')).toBeHidden()
  await page.screenshot({ path: info.outputPath('results-reduced-motion.png') })
  await page.getByRole('button', { name: 'Need MedAI help?' }).first().click()
  await expect(page.getByText(/used your free requests/i)).toBeVisible()
  await page.keyboard.press('Escape')
  await nav(page, 'Achievements')
  await expect(page.getByText('1 outstanding round')).toBeVisible()
  await nav(page, 'Previous tests')
  await page.getByRole('button', { name: 'Review', exact: true }).click()
  await expect(page.locator('.pb-confetti')).toHaveCount(0)
  await page.getByRole('button', { name: 'Continue practicing' }).click()
  await page.getByRole('button', { name: 'Create a custom test' }).click()
  await page.getByRole('button', { name: 'Begin test' }).click()
  await page.getByRole('button', { name: 'End test', exact: true }).click()
  await page.getByRole('button', { name: 'End and see results' }).click()
  await expect(page.getByRole('heading', { name: 'Test results' })).toBeVisible()
})

test('initial load recovers without discarding session', async ({ page }) => {
  const f = await fixture(page)
  f.failLoad()
  await page.goto('/study')
  await expect(page.getByRole('heading', { name: 'Couldn’t open Profbank' })).toBeVisible()
  await page.getByRole('button', { name: 'Retry' }).click()
  await expect(page.getByRole('heading', { name: 'Study snapshot' })).toBeVisible()
})

test('guest completes three questions, reloads local progress, and reaches registration', async () => {
  test.skip(true, 'Guest demo removed — free tier is signed-in only (15 per module).')
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/demo')
  await expect(page.getByText('3 demo questions remaining')).toBeVisible()
  await page.getByRole('button', { name: 'Create a test' }).click()
  await expect(page.getByRole('radio', { name: /timed/i })).toHaveCount(0)
  await page.getByRole('button', { name: 'Begin test' }).click()
  for (let i = 1; i <= 3; i++) {
    await expect(page.getByRole('heading', { name: `Question ${i} of 3` })).toBeVisible()
    await page.getByRole('radio').first().check()
    await page.getByRole('button', { name: 'Submit answer' }).click()
    await page.getByRole('button', { name: i === 3 ? 'See results' : 'Next question' }).click()
  }
  await expect(page.getByText('3 of 3 submitted answers correct.')).toBeVisible()
  await page.screenshot({ path: info.outputPath('guest-completion.png'), fullPage: true })
  await page.reload()
  await expect(page.getByText('0 demo questions remaining')).toBeVisible()
  await page.getByRole('link', { name: 'Create free account' }).click()
  await expect(page).toHaveURL(/\/register$/)
})
