import { test, expect } from '@playwright/test'

test('guest demo loads and offers conversion', async ({ page }) => {
  await page.goto('/demo')
  await expect(page.getByRole('heading', { name: /Try Profbank/i })).toBeVisible({ timeout: 15_000 })
  await expect(page.getByText(/See how MedAI helps/i)).toBeVisible()
})

test('login page links to 3-question demo', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Student login' })).toBeVisible()
  await expect(page.getByRole('link', { name: /3 free questions/i })).toBeVisible()
})

test('pricing shows both plans', async ({ page }) => {
  await page.goto('/pricing')
  await expect(page.getByRole('heading', { name: 'Pricing' })).toBeVisible()
  await expect(page.getByText('Rs. 1,000')).toBeVisible()
  await expect(page.getByText('Rs. 2,500')).toBeVisible()
  await expect(page.getByRole('link', { name: /Unlock Profbank \+ MedAI/i })).toBeVisible()
})