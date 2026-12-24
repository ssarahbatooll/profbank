import { expect, test } from '@playwright/test'

const roles = ['admin', 'superadmin'] as const

for (const role of roles) {
  for (const [label, width] of [
    ['desktop', 1280],
    ['mobile', 390],
  ] as const) {
    test(`${role} sidebar navigation does not trigger GET sign-out (${label})`, async ({ page, request }) => {
      test.skip(process.env.PB_E2E_ISOLATED !== '1', 'Requires isolated Supabase fixture.')

      const destructiveGets: string[] = []
      page.on('request', (req) => {
        const url = req.url()
        if (req.method() === 'GET' && (url.includes('/api/auth/sign-out') || url.includes('/api/admin/study-view'))) {
          destructiveGets.push(url)
        }
      })

      const probe = await request.get('/api/auth/sign-out')
      expect(probe.status()).toBe(405)

      await page.setViewportSize({ width, height: 900 })
      await page.goto('/admin/login')
      await page.getByLabel(/email/i).fill(`${role}@example.test`)
      await page.getByLabel('Password', { exact: true }).fill('fixture-password')
      await page.getByRole('button', { name: 'Sign in', exact: true }).click()
      await expect(page).toHaveURL(/\/admin\/dashboard/)

      const menuButton = page.getByRole('button', { name: 'Admin navigation' })
      if (width <= 768) {
        await expect(menuButton).toBeEnabled({ timeout: 15_000 })
        await menuButton.click()
      }

      const nav = page.getByRole('navigation', { name: 'Admin navigation' })
      const hrefs = await nav.locator('a[href^="/admin"]').evaluateAll((links) =>
        [...new Set(links.map((a) => a.getAttribute('href')!).filter(Boolean))],
      )

      for (const href of hrefs) {
        await page.goto(href, { waitUntil: 'domcontentloaded' })
        await expect(page).not.toHaveURL(/\/admin\/login/)
        await expect(page.locator('main').first()).toBeVisible()
      }

      for (let i = 0; i < 3; i++) {
        for (const href of hrefs.slice(0, Math.min(6, hrefs.length))) {
          await page.goto(href, { waitUntil: 'domcontentloaded' })
        }
      }

      await page.reload()
      await expect(page).not.toHaveURL(/\/admin\/login/)

      expect(destructiveGets, `unexpected destructive GETs: ${destructiveGets.join(', ')}`).toEqual([])

      await page.locator('.pb-admin-side__foot').getByRole('button', { name: 'Sign out' }).click()
      await expect(page).toHaveURL(/\//, { timeout: 15_000 })
    })
  }
}

test('GET sign-out does not clear session cookie on prefetch simulation', async ({ request, page }) => {
  test.skip(process.env.PB_E2E_ISOLATED !== '1', 'Requires isolated fixture.')
  await page.goto('/admin/login')
  await page.getByLabel(/email/i).fill('admin@example.test')
  await page.getByLabel('Password', { exact: true }).fill('fixture-password')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page).toHaveURL(/\/admin\/dashboard/)

  const getRes = await page.request.get('/api/auth/sign-out')
  expect(getRes.status()).toBe(405)

  await page.goto('/admin/students')
  await expect(page).not.toHaveURL(/\/admin\/login/)
})