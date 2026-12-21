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
