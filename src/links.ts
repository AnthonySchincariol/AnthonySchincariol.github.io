import type { Language } from './i18n/language'
import { routes, type Page } from './routes'
export { pages, type Page } from './routes'

export function siteUrl(path: string, base = import.meta.env.BASE_URL) {
  return base.replace(/\/?$/, '/') + path.replace(/^\/+/, '')
}

export function pageUrl(page: Page, language: Language = 'en-CA', base?: string) {
  return siteUrl(routes[language][page], base)
}
