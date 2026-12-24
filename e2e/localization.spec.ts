import { test, expect } from '@playwright/test'
test.use({ locale: 'fr-CA' })

test('uses Canadian French and remembers explicit choices across navigation and refresh', async ({
  page,
}, info) => {
  const mobile = info.project.name === 'mobile'
  await page.goto('./')
  const html = page.locator('html')
  await expect(page).toHaveURL(/\/fr\/$/)
  await expect(html).toHaveAttribute('lang', 'fr-CA')
  await expect(page).toHaveTitle('Accueil | Anthony')
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    'content',
    /Découvrez le portfolio/,
  )
  await expect(page.getByRole('heading')).toHaveText('Je suis Anthony.')
  const english = page.getByRole('button', { name: 'Passer à l’anglais' })
  await english.focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL('./')
  await expect(html).toHaveAttribute('lang', 'en-CA')
  await page.getByRole('link', { name: 'View projects' }).click()
  await page.reload()
  await expect(page.getByRole('heading')).toHaveText('Projects.')
  await page.getByRole('button', { name: 'Switch to French' }).click()
  await expect(page).toHaveURL('fr/projets/')
  for (const [name, path] of [
    ['À propos', 'fr/a-propos/'],
    ['Contact', 'fr/contact/'],
    ['Accueil', 'fr/'],
    ['Projets', 'fr/projets/'],
  ]) {
    if (mobile) await page.getByRole('button', { name: 'Menu' }).click()
    await expect(page.getByText('URL du serveur non configurée')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.getByRole('navigation').getByRole('link', { name, exact: true }).click()
    await expect(page).toHaveURL(path)
    await expect(html).toHaveAttribute('lang', 'fr-CA')
    await expect(page).toHaveTitle(name + ' | Anthony')
    await expect(page.locator('nav [aria-current]')).toHaveText(name)
  }
  await page.reload()
  await expect(page.getByRole('heading')).toHaveText('Projets.')
})

test.describe('French entry points', () => {
  test.use({ locale: 'en-CA' })

  test('switches to English home and respects a later French URL', async ({ page }) => {
    await page.goto('fr/')
    await page.getByRole('button', { name: 'Passer à l’anglais' }).click()
    await expect(page).toHaveTitle('Home | Anthony')
    await page.reload()
    await expect(page).toHaveURL('./')
    await expect(page.getByRole('button', { name: 'Switch to French' })).toBeVisible()
    await page.goto('fr/a-propos/')
    await expect(page.getByRole('button', { name: 'Passer à l’anglais' })).toBeVisible()
  })

  for (const [path, title] of [
    ['fr/', 'Accueil'],
    ['fr/a-propos/', 'À propos'],
    ['fr/projets/', 'Projets'],
    ['fr/contact/', 'Contact'],
  ]) {
    test(path + ' opens in French and survives refresh', async ({ page }) => {
      await page.goto(path)
      for (const refresh of [false, true]) {
        if (refresh) await page.reload()
        await expect(page.getByRole('button', { name: 'Passer à l’anglais' })).toBeVisible()
        await expect(page).toHaveTitle(title + ' | Anthony')
        await expect(page.locator('nav [aria-current]')).toHaveText(title)
      }
    })
  }
})

test('an English page overrides saved French and keeps English on the way home', async ({
  page,
}) => {
  await page.goto('about/')
  await page.getByRole('button', { name: 'Switch to French' }).click()
  await expect(page).toHaveURL('fr/a-propos/')
  await page.goto('projects/')
  await page.getByRole('link', { name: 'Back home' }).click()
  await expect(page).toHaveURL('./')
  await expect(page.getByRole('button', { name: 'Switch to French' })).toBeVisible()
})
