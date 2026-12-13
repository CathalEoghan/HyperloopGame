import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  plugins: [react()],
  // Keep small images (all 300 profile pictures) as files instead of text inside the script (bug #134)
  build: { assetsInlineLimit: 0 },
  // Unit tests (npm test): only the *.test.js files beside the code, not the browser tests in e2e/ (npm run test:e2e)
  test: {
    include: ['src/**/*.test.{js,jsx}'],
    setupFiles: ['src/test/setup.js'],
  },
  resolve: {
    alias: {
      'Managers': fileURLToPath(new URL('../Managers', import.meta.url)),
      'CityManager': fileURLToPath(new URL('../CityManager', import.meta.url)),
      'DevelopmentManager': fileURLToPath(new URL('../DevelopmentManager', import.meta.url)),
      'UpgradeManager': fileURLToPath(new URL('../UpgradeManager', import.meta.url)),
    }
  }
})