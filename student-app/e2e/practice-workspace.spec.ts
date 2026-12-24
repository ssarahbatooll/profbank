import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'

const credsPath = process.env.PB_E2E_CREDS || '/tmp/pb-e2e-practice.json'

test.describe('student question workspace', () => {
  test.skip(!process.env.PB_E2E_PRACTICE, 'Set PB_E2E_PRACTICE=1 with a production server and credentials file.')

  test('answers the current module question and keeps review visible', async ({ page }) => {
    const creds = JSON.parse(readFileSync(credsPath, 'utf8')) as { email: string; password: string }
    await page.goto('/')
    await page.getByLabel('Email').fill(creds.email)
    await page.getByLabel('Password', { exact: true }).fill(creds.password)
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
    await page.waitForURL(/study/)
    await page.getByRole('button', { name: 'Practice', exact: true }).click()
    const medicine = page.locator('.pb-module-card').filter({
      has: page.getByRole('heading', { name: 'Medicine I', exact: true }),
    })
    await medicine.getByRole('button', { name: /Continue|Choose topic|Start/ }).click()
    await expect(page.getByRole('heading', { name: 'Choose a topic' })).toBeVisible({ timeout: 20_000 })
    await page.locator('.pb-topic-card').first().click()
    await expect(page.getByRole('heading', { name: /Question \d+ of \d+/ })).toBeVisible({ timeout: 20_000 })
    if (await page.locator('input[type=radio]').count()) {
      await page.locator('input[type=radio]').first().check()
      await page.getByRole('button', { name: /Submit answer/ }).click()
    }
    await expect(page.getByText('Explanation')).toBeVisible({ timeout: 20_000 })
    await expect(page.getByText(/Question no longer available/i)).toHaveCount(0)
    await expect(page.getByText(/Correct option/)).toBeVisible()
    const heading = await page.getByRole('heading', { name: /Question \d+ of \d+/ }).innerText()
    await page.getByRole('button', { name: 'Next', exact: true }).click()
    await expect(page.getByRole('heading', { name: /Question \d+ of \d+/ })).not.toHaveText(heading, { timeout: 20_000 })
    await page.getByRole('button', { name: 'Previous', exact: true }).click()
    await expect(page.getByText('Explanation')).toBeVisible({ timeout: 20_000 })
  })
})
