import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { Layout } from '../src/components/Layout'
import i18n from '../src/i18n'
import { resources } from '../src/i18n/resources'
import { act } from 'react'
import { languageKey, languages } from '../src/i18n/language'
import { Home } from '../src/pages/Home'
import { About } from '../src/pages/About'
import { Projects } from '../src/pages/Projects'
import { Contact } from '../src/pages/Contact'
import { pages, pageUrl } from '../src/links'

const components = { Home, About, Projects, Contact }
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  localStorage.clear()
})
it.each(pages)('renders localized %s links and switches to the equivalent URL', async (current) => {
  vi.stubEnv('VITE_HUB_URL', '')
  const assign = vi.fn()
  vi.stubGlobal('location', { assign })
  const user = userEvent.setup()
  const Page = components[current]
  render(
    <Layout current={current}>
      <Page />
    </Layout>,
  )
  for (const language of languages) {
    await act(async () => {
      await i18n.changeLanguage(language)
    })
    const { common, ...translations } = resources[language]
    const page = translations[current]
    expect(document.documentElement.lang).toBe(language)
    expect(document.title).toBe(common.nav[current] + ' | Anthony')
    expect(screen.getByText(common.skip)).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: common.main })).toBeInTheDocument()
    for (const id of pages)
      expect(screen.getByRole('link', { name: common.nav[id] })).toHaveAttribute(
        'href',
        pageUrl(id, language),
      )
    expect(screen.getByRole('button', { name: common.menu })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: common.hub.name })).toHaveAccessibleDescription(
      common.hub.missing,
    )
    expect(screen.getByRole('link', { name: common.footer })).toHaveAttribute(
      'href',
      pageUrl('Contact', language),
    )
    if ('label' in page) {
      expect(screen.getByAltText(common.studio)).toBeInTheDocument()
      expect(screen.getByText(page.label)).toBeInTheDocument()
      expect(screen.getByRole('heading')).toHaveTextContent(page.heading + '.')
    } else {
      expect(screen.queryByAltText(common.studio)).not.toBeInTheDocument()
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(page.heading)
      expect(screen.getByText(page.bio)).toBeInTheDocument()
      expect(screen.getAllByRole('article')).toHaveLength(3)
      expect(screen.getByRole('link', { name: page.reach })).toHaveAttribute(
        'href',
        pageUrl('Contact', language),
      )
    }
    expect(screen.getByText(page.body)).toBeInTheDocument()
    expect(
      screen.getByRole('link', {
        name:
          current === 'Home'
            ? translations.Home.projects
            : current === 'About'
              ? common.viewProjects
              : common.backHome,
      }),
    ).toBeInTheDocument()
    if (current === 'Home')
      expect(screen.getByRole('link', { name: translations.Home.more })).toHaveAttribute(
        'href',
        pageUrl('About', language),
      )
    const select = screen.getByRole('combobox', { name: common.switchLanguage })
    expect(select).toHaveValue(language)
    for (const next of languages) {
      expect(
        screen.getByRole('option', { name: resources[next].common.languageName }),
      ).toHaveAttribute('lang', next)
      if (language === next) continue
      await user.selectOptions(select, next)
      expect(assign).toHaveBeenLastCalledWith(pageUrl(current, next))
      expect(localStorage.getItem(languageKey)).toBe(next)
    }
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
