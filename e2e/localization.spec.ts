import { test, expect } from '@playwright/test'
test.use({ locale: 'fr-CA' })

test('uses Canadian French and remembers explicit choices across navigation and refresh', async ({
  page,
}, info) => {
  const mobile = info.project.name === 'mobile'
  await page.goto('./')
  const html = page.locator('html')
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
  await expect(html).toHaveAttribute('lang', 'en-CA')
  await page.getByRole('link', { name: 'View projects' }).click()
  await page.reload()
  await expect(page.getByRole('heading')).toHaveText('Projects.')
  await page.getByRole('button', { name: 'Switch to French' }).click()
  for (const name of ['À propos', 'Contact', 'Accueil', 'Projets']) {
    if (mobile) await page.getByRole('button', { name: 'Menu' }).click()
    await expect(page.getByText('URL du serveur non configurée')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.getByRole('navigation').getByRole('link', { name, exact: true }).click()
    await expect(html).toHaveAttribute('lang', 'fr-CA')
    await expect(page).toHaveTitle(name + ' | Anthony')
    await expect(page.locator('nav [aria-current]')).toHaveText(name)
  }
  await page.reload()
  await expect(page.getByRole('heading')).toHaveText('Projets.')
})
