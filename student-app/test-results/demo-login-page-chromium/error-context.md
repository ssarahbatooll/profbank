# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: demo.spec.ts >> login page
- Location: e2e/demo.spec.ts:10:1

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByRole('heading', { name: 'Student login' })
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByRole('heading', { name: 'Student login' }) with timeout 5000ms
  - waiting for getByRole('heading', { name: 'Student login' })

```

```yaml
- text: Internal Server Error
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test'
  2  | 
  3  | test('guest demo loads dashboard', async ({ page }) => {
  4  |   await page.goto('/demo')
  5  |   await expect(page.getByRole('heading', { name: /Welcome/i })).toBeVisible({ timeout: 15_000 })
  6  |   await page.getByRole('button', { name: 'Create a test' }).click()
  7  |   await expect(page.getByRole('heading', { name: /Create test/i })).toBeVisible()
  8  | })
  9  | 
  10 | test('login page', async ({ page }) => {
  11 |   await page.goto('/')
> 12 |   await expect(page.getByRole('heading', { name: 'Student login' })).toBeVisible()
     |                                                                      ^ Error: expect(locator).toBeVisible() failed
  13 |   await expect(page.getByRole('link', { name: /demo questions/i })).toBeVisible()
  14 | })
```