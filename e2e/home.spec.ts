import { expect, test } from '@playwright/test'
import { resources } from '../src/i18n/resources'
import { routes } from '../src/routes'
import type { Language } from '../src/i18n/language'

test.use({ locale: 'en-CA' })

test('renders all scrolling homepage sections with valid heading hierarchy and studio art', async ({
  page,
}, info) => {
  await page.goto('./')

  const h1 = page.getByRole('heading', { level: 1 })
  await expect(h1).toHaveCount(1)
  await expect(h1).toHaveText('I’m Anthony.')

  const h2 = page.getByRole('heading', { level: 2 })
  await expect(h2).toHaveCount(4)
  await expect(h2).toHaveText([
    resources['en-CA'].Home.summary.heading,
    resources['en-CA'].Home.skills.heading,
    resources['en-CA'].Home.work.heading,
    resources['en-CA'].Home.contact.heading,
  ])

  const h3 = page.getByRole('heading', { level: 3 })
  await expect(h3).toHaveCount(6)

  const studio = page.locator('.studio')
  await expect(studio).toHaveCount(1)
  await expect(studio).toBeVisible()
  await expect(studio).toHaveJSProperty('complete', true)
  expect(await studio.evaluate((el) => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)

  // All demonstration showcases should have accessible technical SVG previews and zero dead links.
  const showcases = page.locator('.home-showcase')
  await expect(showcases).toHaveCount(3)
  await expect(showcases.locator('a, button')).toHaveCount(0)
  await expect(showcases.locator('svg[role="img"]')).toHaveCount(3)

  // Verify scrolling reveals all sections and causes zero horizontal overflow.
  const totalHeight = await page.evaluate(() => document.body.scrollHeight)
  for (let y = 0; y <= totalHeight; y += 500) {
    await page.evaluate((pos) => window.scrollTo(0, pos), y)
    await page.waitForTimeout(100)
  }

  for (const heading of await h2.all()) {
    await expect(heading).toBeVisible()
  }

  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)

  const homePage = page.locator('.home-page')
  if (info.project.name === 'desktop') {
    await expect(homePage).toHaveAttribute('data-motion', 'enabled')
  } else {
    await expect(homePage).toHaveAttribute('data-motion', 'disabled')
  }
})

const localizedCases: readonly { locale: Language; path: string }[] = [
  { locale: 'en-CA', path: './' },
  { locale: 'fr-CA', path: 'fr/' },
  { locale: 'es-ES', path: 'es/' },
]

for (const { locale, path } of localizedCases) {
  test(`localized homepage actions and overflow checks work for ${locale}`, async ({
    page,
    baseURL,
  }) => {
    await page.goto(path)
    const home = resources[locale].Home

    const exploreProjects = page.getByRole('link', { name: home.work.exploreAll })
    await expect(exploreProjects).toHaveAttribute(
      'href',
      new URL(routes[locale].Projects, baseURL).pathname,
    )

    const openContact = page.getByRole('link', { name: home.contact.action })
    await expect(openContact).toHaveAttribute(
      'href',
      new URL(routes[locale].Contact, baseURL).pathname,
    )

    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)

    await openContact.click()
    await expect(page).toHaveURL(routes[locale].Contact)
    await expect(page.locator('html')).toHaveAttribute('lang', locale)
  })
}

test('tablet viewport (768px) renders without horizontal overflow and disables desktop motion', async ({
  page,
}) => {
  await page.setViewportSize({ width: 768, height: 1024 })
  await page.goto('./')
  await expect(page.locator('.home-page')).toHaveAttribute('data-motion', 'disabled')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await expect(page.getByRole('heading', { level: 2, name: 'Featured work' })).toBeVisible()
})

test('reacts dynamically to prefers-reduced-motion changes on desktop', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Desktop motion toggle test')
  await page.goto('./')
  const homePage = page.locator('.home-page')
  await expect(homePage).toHaveAttribute('data-motion', 'enabled')

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(homePage).toHaveAttribute('data-motion', 'disabled')

  const reveals = page.locator('.home-reveal')
  const count = await reveals.count()
  expect(count).toBeGreaterThan(0)
  for (let i = 0; i < count; i++) {
    await expect(reveals.nth(i)).toHaveAttribute('data-reveal', 'visible')
    await expect(reveals.nth(i)).toHaveCSS('opacity', '1')
  }

  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(homePage).toHaveAttribute('data-motion', 'enabled')
})

test('keyboard focus reaches homepage actions with visible focus outlines', async ({ page }) => {
  await page.goto('./')
  const projectsLink = page.getByRole('link', { name: 'Explore the projects page' })
  await projectsLink.focus()
  await expect(projectsLink).toBeFocused()
  await expect(projectsLink).toHaveCSS('outline-style', 'solid')

  const contactLink = page.getByRole('link', { name: 'Open contact page' })
  await contactLink.focus()
  await expect(contactLink).toBeFocused()
  await expect(contactLink).toHaveCSS('outline-style', 'solid')
  await page.keyboard.press('Enter')
  await expect(page).toHaveTitle('Contact | Anthony')
})
