import { test, expect, type Page } from '@playwright/test'
import { languages } from '../src/i18n/language'
import { resources } from '../src/i18n/resources'
import { routes } from '../src/routes'
import { view } from '../src/visualization/config'

test.use({ locale: 'en-CA' })
test.afterEach(async ({ page }) => {
  expect((await page.pageErrors()).map((error) => error.message)).toEqual([])
})

async function staticHome(page: Page) {
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Anthony Schincariol')
  await expect(page.locator('.static-network')).toBeVisible()
  await expect(page.locator('canvas')).toHaveCount(0)
  await expect(page.locator('.motion')).toBeHidden()
  await expect(page.getByRole('article')).toHaveCount(3)
  await expect(page.getByText(resources['en-CA'].Home.bio)).toHaveCSS('opacity', '1')
  await expect(page.getByRole('link', { name: 'Contact me' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
}

test('localized portfolio sections, launcher outside menu and real destinations', async ({
  page,
  baseURL,
}) => {
  for (const locale of languages) {
    const { Home: t, common } = resources[locale]
    const paths = routes[locale]
    await page.goto('./' + paths.Home)
    const hub = page.getByRole('button', { name: common.hub.name })
    await expect(hub).toBeInViewport()
    await expect(hub).toBeDisabled()
    await expect(hub).toHaveAccessibleDescription(common.hub.missing)
    await expect(page.getByRole('combobox')).toHaveValue(locale)
    await expect(page.getByRole('heading', { name: t.about })).toBeAttached()
    for (const [name, path] of [
      [t.more, paths.About],
      [t.projects, paths.Projects],
      [t.reach, paths.Contact],
    ]) {
      await expect(page.getByRole('link', { name, exact: true })).toHaveAttribute(
        'href',
        new URL(path, baseURL).pathname,
      )
    }
    for (const project of [t.review, t.multi, t.transfer]) {
      const article = page.getByRole('article').filter({ hasText: project.title })
      await expect(article).toContainText(project.summary)
      await expect(article.getByRole('listitem')).toHaveText(project.tech.split(' · '))
    }
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight))
    await expect(hub).toBeInViewport()
    await expect(page.getByRole('link', { name: t.reach })).toBeInViewport()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
})

test('reduced motion and narrow viewports keep the complete static page without the scene bundle', async ({
  page,
}) => {
  const scripts: string[] = []
  page.on('request', (r) => {
    if (r.resourceType() === 'script') scripts.push(r.url())
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./')
  await staticHome(page)
  await page.setViewportSize({ width: 375, height: 812 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.reload()
  await staticHome(page)
  await page.goto('about/')
  await expect(page.locator('.studio')).toBeVisible()
  expect(scripts.some((url) => url.includes('createScene'))).toBe(false)
})

test('touch input keeps the static page even at desktop width', async ({ browser, baseURL }) => {
  const context = await browser.newContext({
    hasTouch: true,
    viewport: { width: 1440, height: 900 },
    baseURL,
  })
  try {
    const page = await context.newPage()
    await page.goto('./')
    await staticHome(page)
    expect(await page.pageErrors()).toEqual([])
  } finally {
    await context.close()
  }
})

test('WebGL failure keeps navigation, all sections and language switching', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null
  })
  await page.goto('./')
  await staticHome(page)
  await page.getByRole('combobox').selectOption('fr-CA')
  await expect(page).toHaveURL('fr/')
  await page.getByRole('link', { name: 'En savoir plus sur moi' }).click()
  await expect(page).toHaveURL('fr/a-propos/')
})

test('keyboard access reaches the reading position and About page', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('link', { name: 'View projects' }).focus()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Scroll to explore' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('.reading')).toBeInViewport()
  await page.keyboard.press('Tab')
  const more = page.getByRole('link', { name: 'More about me' })
  await expect(more).toBeFocused()
  await expect(more).toBeInViewport()
  await expect(more).toHaveCSS('outline-style', 'solid')
  await more.press('Enter')
  await expect(page).toHaveURL('about/')
})

test('desktop scroll reverses while paused and a live motion change tears down WebGL', async ({
  page,
}, info) => {
  if (info.project.name === 'mobile') {
    await page.goto('./')
    await staticHome(page)
    return
  }
  await page.goto('./')
  const live = page.locator('.home[data-live] canvas')
  await expect(live).toBeVisible()
  await page.getByRole('button', { name: 'Pause motion' }).click()
  const resume = page.getByRole('button', { name: 'Resume motion' })
  await expect(resume).toBeVisible()
  const scroll = async (y: number) => page.evaluate((v) => scrollTo(0, v * innerHeight), y)
  await scroll(2)
  await expect(page.locator('.reading > div')).toHaveCSS('opacity', '1')
  await expect(page.locator('.headline')).toHaveCSS('opacity', '0')
  await scroll(view.travel)
  await expect(page.locator('.arena-guide')).toHaveCSS('opacity', '1')
  await scroll(0)
  await expect(page.locator('.headline')).toHaveCSS('opacity', '1')
  await resume.click()
  // At the input opening the upper-left sphere fills a broad area.
  await scroll(0.99)
  await page.mouse.move(408, 274)
  await expect(page.locator('.neuron-info')).toHaveText(/Layer 1 · Neuron \d+ · Activation/)
  await page.mouse.move(85, 45)
  await expect(page.locator('.neuron-info')).toBeHidden()
  await scroll(2)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(live).toHaveCount(0)
  await staticHome(page)
  await expect(page.locator('.reading h2')).toBeInViewport()
  await expect(page.locator('.headline')).toHaveCSS('opacity', '1')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(live).toHaveCount(1)
  await live.dispatchEvent('webglcontextlost')
  await staticHome(page)
})

test('compact navigation keeps the language switcher and the Hub clear of the links', async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const locale of ['fr-CA', 'es-ES'] as const) {
    const mobile = info.project.name === 'mobile'
    await page.goto('./' + routes[locale].Home)
    await expect(page.getByRole('combobox')).toBeVisible()
    for (const width of mobile ? [320, 375] : [961, 1024, 1231, 1366]) {
      await page.setViewportSize({ width, height: 768 })
      const clear = await page.evaluate((mobile) => {
        const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect()
        const language = rect('select'),
          hub = rect('.hub button')
        return (
          language.right <= hub.left &&
          (mobile
            ? rect('.toggle').left >= hub.right && Math.abs(rect('.toggle').top - language.top) < 10
            : rect('nav').right + 10 < language.left)
        )
      }, mobile)
      expect(clear, locale + ' ' + String(width)).toBe(true)
    }
    await page.locator('.explore').click()
    const title = await page.locator('.reading h2').boundingBox()
    expect(title!.y).toBeGreaterThan(90)
  }
})

test('Back from About returns to a fully legible reading position', async ({ page }, info) => {
  await page.goto('./')
  if (info.project.name === 'desktop') {
    await expect(page.locator('canvas')).toBeVisible()
    await page.evaluate(() => scrollTo(0, 2.08 * innerHeight))
  } else await page.locator('.explore').click()
  const about = page.locator('.reading > div')
  await expect(about).toHaveCSS('opacity', '1')
  await about.getByRole('link').click()
  await expect(page).toHaveURL('about/')
  await page.goBack()
  if (info.project.name === 'desktop') await expect(page.locator('canvas')).toBeVisible()
  await expect(about).toHaveCSS('opacity', '1')
  await expect(about.locator('h2')).toBeInViewport()
})
