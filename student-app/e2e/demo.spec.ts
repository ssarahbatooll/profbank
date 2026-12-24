import { test, expect } from '@playwright/test'

test('demo route sends users to free account registration', async ({ page }) => {
  await page.goto('/demo')
  await expect(page).toHaveURL(/\/register/, { timeout: 15_000 })
})

test('login page links to free demo registration', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Student login' })).toBeVisible()
  await expect(page.getByRole('link', { name: /Start free demo/i })).toBeVisible()
})

test('pricing shows both plans', async ({ page }) => {
  await page.goto('/pricing')
  await expect(page.getByRole('heading', { name: 'Pricing' })).toBeVisible()
  await expect(page.getByText('Rs. 1,000')).toBeVisible()
  await expect(page.getByText('Rs. 2,500')).toBeVisible()
  await expect(page.getByRole('link', { name: /Unlock Profbank \+ MedAI/i })).toBeVisible()
})