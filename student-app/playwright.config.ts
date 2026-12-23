import { defineConfig, devices } from '@playwright/test'

const isolated = process.env.PB_E2E_ISOLATED === '1'

export default defineConfig({
  testDir: './e2e',
  outputDir: '.playwright-output',
  timeout: 60_000,
  use: {
    actionTimeout: 10_000,
    baseURL: isolated ? 'http://127.0.0.1:3102' : process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:3001',
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  ...(isolated ? { webServer: [
    { command: 'node e2e/supabase-fixture.mjs', url: 'http://127.0.0.1:3199/ready' },
    {
      command: 'npm run dev:stable -- --hostname 127.0.0.1 --port 3102',
      url: 'http://127.0.0.1:3102',
      timeout: 60_000,
      env: {
        SUPABASE_URL: 'http://127.0.0.1:3199', SUPABASE_ANON_KEY: 'test-fixture-anon',
        SUPABASE_SERVICE_ROLE_KEY: 'test-fixture-service', SESSION_SECRET: 'test-fixture-session-secret',
        OPENAI_API_KEY: '', STANDARD_INTRO_URL: '', MEDAI_INTRO_URL: '', PB_NEXT_DIST_DIR: '.next-e2e',
      },
    },
  ] } : {}),
})