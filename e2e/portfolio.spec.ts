import { test, expect } from '@playwright/test'
test.use({ locale: 'en-CA' })
const pages = ['Home', 'About', 'Projects', 'Contact']
for (const name of pages) {
  test(name + ' loads directly and survives refresh', async ({ page }, info) => {
    const requests: string[] = []
    page.on('request', (request) => {
      if (['fetch', 'xhr', 'websocket'].includes(request.resourceType()))
        requests.push(request.url())
    })
    await page.goto(name === 'Home' ? './' : name.toLowerCase() + '/')
    for (const refresh of [false, true]) {
      if (refresh) await page.reload()
      await expect(page).toHaveTitle(name + ' | Anthony')
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      if (name === 'Home') {
        await expect(page.locator('.studio')).toHaveCount(0)
        await expect(page.getByRole('article')).toHaveCount(3)
      } else {
        await expect(page.locator('.studio')).toHaveJSProperty('complete', true)
        expect(
          await page.locator('.studio').evaluate((el) => (el as HTMLImageElement).naturalWidth),
        ).toBeGreaterThan(0)
      }
      if (info.project.name === 'mobile') {
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
          true,
        )
        await page.getByRole('button', { name: 'Menu' }).click()
      }
      await expect(page.locator('#menu nav [aria-current]')).toHaveText(name)
      const hub = page.getByRole('button', { name: 'Activity Hub' })
      await expect(hub).toBeDisabled()
      await expect(page.getByText('Server URL not configured')).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      )
    }
    // Only trained actor assets may use fetch. No Hub requests or websockets.
    const base = new URL('./', page.url()).href
    for (const request of requests) {
      expect(name).toBe('Home')
      expect(info.project.name).toBe('desktop')
      expect(
        ['mappo.json', 'mappo.bin', 'ippo.json', 'ippo.bin'].map(
          (file) => base + 'models/enemy-movement/' + file,
        ),
      ).toContain(request)
    }
  })
}
test('keyboard navigation and history', async ({ page }, info) => {
  await page.goto('./')
  const tab = () => page.keyboard.press('Tab')
  // React can mount the first tab stop after the document load event.
  const skipLink = page.getByRole('link', { name: 'Skip to content' })
  await expect(skipLink).toBeAttached()
  await tab()
  await expect(skipLink).toBeFocused()
  await expect(skipLink).toBeInViewport()
  await tab()
  await tab()
  await expect(page.getByRole('combobox', { name: 'Change language' })).toBeFocused()
  if (info.project.name === 'mobile') {
    await tab()
    const toggle = page.getByRole('button', { name: 'Menu' })
    await expect(toggle).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  }
  for (const name of pages) {
    await tab()
    const link = page.locator('#menu nav').getByRole('link', { name })
    await expect(link).toBeFocused()
    const path = name === 'Home' ? './' : name.toLowerCase() + '/'
    await expect(link).toHaveAttribute('href', new URL(path, page.url()).pathname)
    await expect(link).toHaveCSS('outline-style', 'solid')
  }
  await page.keyboard.press('Enter')
  await expect(page).toHaveTitle('Contact | Anthony')
  await page.goBack()
  await expect(page).toHaveTitle('Home | Anthony')
})
