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
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Anthony Schincariol')
  await expect(page.getByText('Des portes logiques aux modèles de langage.')).toBeVisible()
  await page.getByRole('combobox', { name: 'Changer de langue' }).selectOption('en-CA')
  await expect(page).toHaveURL('./')
  await expect(html).toHaveAttribute('lang', 'en-CA')
  if (mobile) await page.getByRole('button', { name: 'Menu' }).click()
  await page.locator('#menu nav').getByRole('link', { name: 'Projects' }).click()
  await page.reload()
  await expect(page.getByRole('heading')).toHaveText('Projects.')
  await page.getByRole('combobox', { name: 'Change language' }).press('f')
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
    await page.locator('#menu nav').getByRole('link', { name, exact: true }).click()
    await expect(page).toHaveURL(path)
    await expect(html).toHaveAttribute('lang', 'fr-CA')
    await expect(page).toHaveTitle(name + ' | Anthony')
    await expect(page.locator('#menu nav [aria-current]')).toHaveText(name)
  }
  await page.reload()
  await expect(page.getByRole('heading')).toHaveText('Projets.')
})

test.describe('French entry points', () => {
  test.use({ locale: 'en-CA' })

  test('switches to English home and respects a later French URL', async ({ page }) => {
    await page.goto('fr/')
    await page.getByRole('combobox', { name: 'Changer de langue' }).selectOption('en-CA')
    await expect(page).toHaveTitle('Home | Anthony')
    await page.reload()
    await expect(page).toHaveURL('./')
    await expect(page.getByRole('combobox', { name: 'Change language' })).toBeVisible()
    await page.goto('fr/a-propos/')
    await expect(page.getByRole('combobox', { name: 'Changer de langue' })).toBeVisible()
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
        await expect(page.getByRole('combobox', { name: 'Changer de langue' })).toBeVisible()
        await expect(page).toHaveTitle(title + ' | Anthony')
        await expect(page.locator('#menu nav [aria-current]')).toHaveText(title)
      }
    })
  }
})

test('an English page overrides saved French and keeps English on the way home', async ({
  page,
}) => {
  await page.goto('about/')
  await page.getByRole('combobox', { name: 'Change language' }).selectOption('fr-CA')
  await expect(page).toHaveURL('fr/a-propos/')
  await page.goto('projects/')
  await page.getByRole('link', { name: 'Back home' }).click()
  await expect(page).toHaveURL('./')
  await expect(page.getByRole('combobox', { name: 'Change language' })).toBeVisible()
})

test.describe('localized history and persistence', () => {
  test.use({ locale: 'en-CA' })

  test('Back restores English home while a fresh visit uses saved French', async ({ page }) => {
    await page.goto('./')
    await page.getByRole('combobox', { name: 'Change language' }).selectOption('fr-CA')
    await expect(page).toHaveURL('fr/')
    await page.goBack()
    await expect(page.getByRole('combobox', { name: 'Change language' })).toBeVisible()
    await expect(page).toHaveURL('./')
    await page.reload()
    await expect(page.getByRole('combobox', { name: 'Change language' })).toBeVisible()
    await page.goto('about/')
    await page.goto('./')
    await expect(page).toHaveURL('fr/')
  })

  test('localized actions, footer and brand survive switching, Back and refresh', async ({
    page,
    baseURL,
  }) => {
    await page.goto('about/')
    await page.getByRole('combobox', { name: 'Change language' }).selectOption('fr-CA')
    await expect(page).toHaveURL('fr/a-propos/')
    await page.locator('.brand').click()
    await expect(page).toHaveURL('fr/')
    await expect(page.getByRole('link', { name: 'En savoir plus sur moi' })).toHaveAttribute(
      'href',
      new URL('fr/a-propos/', baseURL).pathname,
    )
    await page.locator('#platformer').getByRole('link', { name: 'Voir le projet' }).click()
    await expect(page).toHaveURL('fr/projets/')
    await page.locator('footer a').click()
    await expect(page).toHaveURL('fr/contact/')
    await page.getByRole('combobox', { name: 'Changer de langue' }).selectOption('en-CA')
    await expect(page).toHaveURL('contact/')
    await page.goBack()
    await page.reload()
    await expect(page).toHaveURL('fr/contact/')
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr-CA')
    await page.goto('./')
    await expect(page.getByRole('combobox', { name: 'Change language' })).toBeVisible()
  })
})

test.describe('Spanish routes', () => {
  test.use({ locale: 'es-ES' })

  test('uses Spanish on first visit and keeps page links in Spanish', async ({ page }, info) => {
    await page.goto('./')
    await expect(page).toHaveURL('es/')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Anthony Schincariol')
    await expect(page.getByText('De las puertas lógicas a los modelos de lenguaje.')).toBeVisible()
    const select = page.getByRole('combobox', { name: 'Cambiar de idioma' })
    await expect(select.locator('option')).toHaveText(['English', 'Français', 'Español'])
    await page.getByRole('link', { name: 'Más sobre mí' }).click()
    await expect(page).toHaveURL('es/objetivo/')
    await page.getByRole('link', { name: 'Ver proyectos' }).click()
    await expect(page).toHaveURL('es/proyectos/')
    await page.getByRole('link', { name: 'Escríbeme' }).click()
    await expect(page).toHaveURL('es/contacto/')
    await page.getByRole('link', { name: 'Volver al inicio' }).click()
    await expect(page).toHaveURL('es/')
    for (const [name, path] of [
      ['Sobre mí', 'es/objetivo/'],
      ['Proyectos', 'es/proyectos/'],
      ['Contacto', 'es/contacto/'],
      ['Inicio', 'es/'],
    ]) {
      if (info.project.name === 'mobile') await page.getByRole('button', { name: 'Menú' }).click()
      await expect(page.getByRole('button', { name: 'Centro de actividades' })).toBeDisabled()
      await page.locator('#menu nav').getByRole('link', { name, exact: true }).click()
      await expect(page).toHaveURL(path)
      await page.reload()
      await expect(select).toHaveValue('es-ES')
      await expect(page).toHaveTitle(name + ' | Anthony')
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      )
    }
  })
})

test('Spanish URLs, history and saved choices work with a French browser', async ({ page }) => {
  const select = page.getByRole('combobox')
  await page.goto('about/')
  await select.selectOption('es-ES')
  await expect(page).toHaveURL('es/objetivo/')
  await expect(select).toHaveValue('es-ES')
  await select.selectOption('fr-CA')
  await expect(page).toHaveURL('fr/a-propos/')
  await page.goBack()
  await expect(page).toHaveURL('es/objetivo/')
  await expect(select).toHaveValue('es-ES')
  await page.goto('es/contacto/')
  await expect(page.getByRole('heading')).toHaveText('Contacto.')
  await select.selectOption('en-CA')
  await expect(page).toHaveURL('contact/')
  await select.selectOption('es-ES')
  await expect(page).toHaveURL('es/contacto/')
  await page.goto('./')
  await expect(page).toHaveURL('es/')
  await expect(select).toHaveValue('es-ES')
})
