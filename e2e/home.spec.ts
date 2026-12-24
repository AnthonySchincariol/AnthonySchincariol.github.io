import { expect, test, type Page } from '@playwright/test'
import { languages } from '../src/i18n/language'
import { resources } from '../src/i18n/resources'
import { routes } from '../src/routes'

test.use({ locale: 'en-CA' })

async function checkLayout(page: Page) {
  const width = page.viewportSize()!.width
  const heading = await page.getByRole('heading', { level: 1 }).boundingBox()
  const image = await page.locator('.hero .studio').boundingBox()
  if (width > 960) {
    expect(image!.x).toBeGreaterThan(heading!.x + heading!.width)
  } else {
    expect(image!.y).toBeGreaterThan(heading!.y + heading!.height)
  }
  for (const section of await page.locator('main > section').all()) {
    await section.scrollIntoViewIfNeeded()
    await expect(section).toBeInViewport()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    )
  }
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
  await expect(page.getByRole('contentinfo')).toBeInViewport()
}

for (const language of languages) {
  test(`${language} scrolling sections, illustrations and actions`, async ({
    page,
    baseURL,
  }, info) => {
    const { Home: home, common } = resources[language]
    const paths = routes[language]
    await page.goto('./' + paths.Home)
    const main = page.getByRole('main')
    await expect(main.getByRole('heading', { level: 1 })).toHaveText(home.heading + '.')
    await expect(main.getByRole('heading', { level: 2 })).toHaveText([
      home.summary.heading,
      home.skills.heading,
      home.work.heading,
      home.contact.heading,
    ])
    await expect(main.getByRole('heading', { level: 3 })).toHaveText([
      home.skills.software.heading,
      home.skills.ai.heading,
      home.skills.tools.heading,
      home.work.landscape.heading,
      home.work.scope.heading,
      home.work.maze.heading,
    ])
    await expect(main.getByRole('img', { name: common.studio })).toBeInViewport()
    await expect(main.getByText(home.work.note)).toBeVisible()
    await expect(main.getByRole('article')).toHaveCount(3)
    await expect(main.getByRole('article').getByRole('link')).toHaveCount(0)
    await expect(main.getByRole('link')).toHaveCount(5)
    for (const [name, path] of [
      [common.viewProjects, paths.Projects],
      [home.about, paths.About],
      [home.work.action, paths.Projects],
      [home.contact.action, paths.Contact],
    ]) {
      await expect(main.getByRole('link', { name, exact: true })).toHaveAttribute(
        'href',
        new URL(path, baseURL).pathname,
      )
    }
    await main.getByRole('link', { name: home.explore }).click()
    await expect(page.locator('#summary')).toBeInViewport()
    await checkLayout(page)
    if (info.project.name === 'desktop') {
      await page.setViewportSize({ width: 768, height: 1024 })
      await checkLayout(page)
    }
    await main.getByRole('link', { name: home.work.action }).click()
    await expect(page).toHaveURL(paths.Projects)
    await page.goBack()
    await main.getByRole('link', { name: home.contact.action }).click()
    await expect(page).toHaveURL(paths.Contact)
  })
}

test('skip link and section navigation keep visible keyboard focus', async ({ page }) => {
  await page.goto('./')
  const skip = page.getByRole('link', { name: 'Skip to content' })
  await expect(skip).toBeAttached()
  await page.keyboard.press('Tab')
  await expect(skip).toBeFocused()
  await page.keyboard.press('Enter')
  const main = page.getByRole('main')
  await expect(main).toBeFocused()
  for (const name of [
    'View projects',
    'About me',
    'Scroll to explore',
    'Browse all projects',
    'Contact me',
  ]) {
    await page.keyboard.press('Tab')
    const link = main.getByRole('link', { name, exact: true })
    await expect(link).toBeFocused()
    await expect(link).toBeInViewport()
    await expect(link).toHaveCSS('outline-style', 'solid')
    if (name === 'Scroll to explore') {
      await page.keyboard.press('Enter')
      await expect(page.locator('#summary')).toBeFocused()
    }
  }
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL('contact/')
})

test('entrances follow viewport and live reduced-motion changes', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('./')
  const greeting = page.locator('.greeting')
  const preview = page.getByRole('article').first()
  const desktop = info.project.name === 'desktop'
  await expect(greeting).toHaveCSS('animation-name', desktop ? 'home-enter' : 'none')
  await expect(preview).toHaveCSS('animation-name', 'none')
  await preview.scrollIntoViewIfNeeded()
  await expect(preview).toHaveCSS('animation-name', desktop ? 'home-enter' : 'none')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(greeting).toHaveCSS('animation-name', 'none')
  await expect(preview).toHaveCSS('animation-name', 'none')
  await expect(preview).toHaveCSS('opacity', '1')
  await expect(page.locator('.all-projects')).toHaveCSS('transition-duration', '0s')
  await expect(page.locator('main .entered')).toHaveCount(0)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(preview).toHaveCSS('animation-name', desktop ? 'home-enter' : 'none')
  await page.setViewportSize({ width: 960, height: 900 })
  await expect(preview).toHaveCSS('animation-name', 'none')
  await expect(page.locator('main .entered')).toHaveCount(0)
})
