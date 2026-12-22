import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { Layout } from '../src/components/Layout'
import i18n, { resources } from '../src/i18n'
import { languageKey } from '../src/i18n/language'
import { Home } from '../src/pages/Home'
import { About } from '../src/pages/About'
import { Projects } from '../src/pages/Projects'
import { Contact } from '../src/pages/Contact'
import { pages } from '../src/links'

const components = { Home, About, Projects, Contact }
afterEach(async () => {
  vi.unstubAllEnvs()
  localStorage.clear()
  await i18n.changeLanguage('en-CA')
})
it.each(pages)('translates %s and all shared content in place', async (current) => {
  vi.stubEnv('VITE_HUB_URL', '')
  const user = userEvent.setup()
  const Page = components[current]
  render(
    <Layout current={current}>
      <Page />
    </Layout>,
  )
  for (const language of ['en-CA', 'fr-CA'] as const) {
    const { common, ...translations } = resources[language]
    const page = translations[current]
    expect(document.documentElement.lang).toBe(language)
    expect(document.title).toBe(common.nav[current] + ' | Anthony')
    expect(screen.getByText(common.skip)).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: common.main })).toBeInTheDocument()
    for (const name of Object.values(common.nav))
      expect(screen.getByRole('link', { name })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: common.menu })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: common.hub.name })).toHaveAccessibleDescription(
      common.hub.missing,
    )
    expect(screen.getByRole('link', { name: common.footer })).toBeInTheDocument()
    expect(screen.getByAltText(common.studio)).toBeInTheDocument()
    expect(screen.getByText(page.label)).toBeInTheDocument()
    expect(screen.getByRole('heading')).toHaveTextContent(page.heading + '.')
    expect(screen.getByText(page.body)).toBeInTheDocument()
    expect(
      screen.getByRole('link', {
        name: current === 'Home' || current === 'About' ? common.viewProjects : common.backHome,
      }),
    ).toBeInTheDocument()
    if (current === 'Home')
      expect(screen.getByRole('link', { name: translations.Home.about })).toBeInTheDocument()
    const button = screen.getByRole('button', { name: common.switchLanguage })
    expect(button).toHaveTextContent(common.switchCode)
    await user.click(button)
    expect(button).toHaveFocus()
    expect(localStorage.getItem(languageKey)).toBe(language === 'en-CA' ? 'fr-CA' : 'en-CA')
  }
})
it('translates the pending Hub status when configured', async () => {
  vi.stubEnv('VITE_HUB_URL', 'https://example.invalid')
  await i18n.changeLanguage('fr-CA')
  render(
    <Layout current="Home">
      <Home />
    </Layout>,
  )
  expect(screen.getByText(resources['fr-CA'].common.hub.pending)).toBeInTheDocument()
})
