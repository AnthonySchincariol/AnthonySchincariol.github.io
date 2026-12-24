import { expect, it } from 'vitest'
import { siteUrl, pageUrl } from '../src/links'
it.each([
  ['/', 'about/', '/about/'],
  ['/portfolio/', '/projects/example/', '/portfolio/projects/example/'],
  ['/portfolio', 'favicon.svg', '/portfolio/favicon.svg'],
  ['/portfolio/', '', '/portfolio/'],
])('joins %s and %s', (base, path, result) => {
  expect(siteUrl(path, base)).toBe(result)
})
it('uses directory links', () => {
  expect(pageUrl('Home')).toBe('/')
  expect(pageUrl('Projects')).toBe('/projects/')
})

const routes = [
  ['Home', '', 'fr/'],
  ['About', 'about/', 'fr/a-propos/'],
  ['Projects', 'projects/', 'fr/projets/'],
  ['Contact', 'contact/', 'fr/contact/'],
] as const

for (const base of ['/', '/portfolio/']) {
  it.each(routes)(`builds %s links under ${base}`, (page, english, french) => {
    expect(pageUrl(page, undefined, base)).toBe(base + english)
    expect(pageUrl(page, 'en-CA', base)).toBe(base + english)
    expect(pageUrl(page, 'fr-CA', base)).toBe(base + french)
  })
}
