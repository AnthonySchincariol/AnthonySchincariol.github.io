import { expect, test } from '@playwright/test'
import { languages } from '../src/i18n/language'
import { resources } from '../src/i18n/resources'
import { pages, routes } from '../src/routes'

test.use({ javaScriptEnabled: false })

test('built HTML contains localized metadata and reciprocal alternate URLs', async ({
  page,
  baseURL,
}) => {
  const origin = 'https://anthonyschincariol.github.io'
  const base = new URL(baseURL!).pathname
  for (const id of pages) {
    for (const language of languages) {
      const path = routes[language][id]
      const messages = resources[language]
      await page.goto('./' + path)
      await expect(page.locator('html')).toHaveAttribute('lang', language)
      await expect(page).toHaveTitle(messages.common.nav[id] + ' | Anthony')
      await expect(page.locator('meta[name="description"]')).toHaveAttribute(
        'content',
        messages[id].description,
      )
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        origin + base + path,
      )
      for (const locale of languages) {
        await expect(page.locator(`link[rel="alternate"][hreflang="${locale}"]`)).toHaveAttribute(
          'href',
          origin + base + routes[locale][id],
        )
      }
    }
  }
})
