import { test, expect } from '@playwright/test'

test('student cannot load admin dashboard without staff session', async ({ page }) => {
  const r = await page.goto('/admin/dashboard')
  expect(r?.status()).toBeLessThan(500)
  await expect(page).toHaveURL(/\/admin\/login/)
})

test('admin API rejects unauthenticated requests', async ({ request }) => {
  const r = await request.post('/api/admin', {
    data: { op: 'dashboard' },
  })
  expect(r.status()).toBe(401)
})