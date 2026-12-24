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
  ['Home', '', 'fr/', 'es/'],
  ['About', 'about/', 'fr/a-propos/', 'es/objetivo/'],
  ['Projects', 'projects/', 'fr/projets/', 'es/proyectos/'],
  ['Contact', 'contact/', 'fr/contact/', 'es/contacto/'],
] as const

for (const base of ['/', '/portfolio/']) {
  it.each(routes)(`builds %s links under ${base}`, (page, english, french, spanish) => {
    expect(pageUrl(page, undefined, base)).toBe(base + english)
    expect(pageUrl(page, 'en-CA', base)).toBe(base + english)
    expect(pageUrl(page, 'fr-CA', base)).toBe(base + french)
    expect(pageUrl(page, 'es-ES', base)).toBe(base + spanish)
  })
}
