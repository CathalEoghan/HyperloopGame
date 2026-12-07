// End-to-end tests: they play the real game in a browser (npm run test:e2e). See e2e/README.md.
import { defineConfig } from '@playwright/test'

const PORT = 5199

export default defineConfig({
    testDir: './e2e',
    // The 3D globe makes the game slow to load in a test browser, so each test gets plenty of time
    timeout: 120_000,
    expect: { timeout: 15_000 },
    workers: process.env.CI ? 1 : 2,
    reporter: [['list']],
    // Plays through the opening screens once and keeps the new game, so each test can start from it
    globalSetup: './e2e/global-setup.js',
    use: {
        baseURL: `http://localhost:${PORT}`,
        viewport: { width: 1440, height: 900 },
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
    },
    webServer: {
        command: `npx vite --port ${PORT} --strictPort`,
        url: `http://localhost:${PORT}`,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
    },
})
