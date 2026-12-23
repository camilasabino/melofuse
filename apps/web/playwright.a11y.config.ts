import { defineConfig, devices } from '@playwright/test'
import { isolatedConfig } from './e2e/isolation/config'

const isolated = isolatedConfig()

export default defineConfig({
  ...isolated,
  testDir: './e2e',
  testMatch: '**/*.a11y.ts',
  outputDir: './test-results/a11y',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: 'list',
  use: {
    ...isolated.use,
    locale: 'en-US',
    trace: 'off',
    video: 'off',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } } },
  ],
})
