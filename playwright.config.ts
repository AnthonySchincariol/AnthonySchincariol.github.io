import { defineConfig } from '@playwright/test'
const base = process.env.TEST_PREFIX === '1' ? '/portfolio/' : '/'
const baseURL = 'http://127.0.0.1:4173' + base
export default defineConfig({
  testDir: './e2e',
  webServer: {
    command:
      'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort --base ' +
      base +
      (base === '/' ? '' : ' --outDir ../dist-prefix'),
    url: baseURL,
  },
  use: { baseURL, screenshot: 'only-on-failure' },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { viewport: { width: 375, height: 812 }, reducedMotion: 'reduce' } },
  ],
})
