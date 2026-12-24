import { test, expect } from '@playwright/test'

test('demo route sends users back to sign in', async ({ page }) => {
  await page.goto('/demo')
  await expect(page).toHaveURL(/\/$/, { timeout: 15_000 })
})

test('login page has no public signup or demo links', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
  await expect(page.getByRole('link', { name: /Start free demo/i })).toHaveCount(0)
  await expect(page.getByRole('link', { name: /Create account/i })).toHaveCount(0)
})

test('pricing is closed', async ({ page }) => {
  await page.goto('/pricing')
  await expect(page).toHaveURL(/\/$/, { timeout: 15_000 })
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
})

test('registration is closed', async ({ page }) => {
  await page.goto('/register')
  await expect(page.getByRole('heading', { name: 'Registration is closed' })).toBeVisible()
})
