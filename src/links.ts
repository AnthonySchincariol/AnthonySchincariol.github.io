export const pages = ['Home', 'About', 'Projects', 'Contact'] as const
export type Page = (typeof pages)[number]
export function siteUrl(path: string, base = import.meta.env.BASE_URL) {
  return base.replace(/\/?$/, '/') + path.replace(/^\/+/, '')
}
export function pageUrl(page: Page) {
  return siteUrl(page === 'Home' ? '' : page.toLowerCase() + '/')
}
