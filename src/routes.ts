import type { Language } from './i18n/language'

export const pages = ['Home', 'About', 'Projects', 'Contact'] as const
export type Page = (typeof pages)[number]

export const routes = {
  'en-CA': { Home: '', About: 'about/', Projects: 'projects/', Contact: 'contact/' },
  'fr-CA': { Home: 'fr/', About: 'fr/a-propos/', Projects: 'fr/projets/', Contact: 'fr/contact/' },
  'es-ES': {
    Home: 'es/',
    About: 'es/objetivo/',
    Projects: 'es/proyectos/',
    Contact: 'es/contacto/',
  },
} satisfies Record<Language, Record<Page, string>>
