import type { Language } from './language'
import common from './locales/en/common.json' with { type: 'json' }
import Home from './locales/en/home.json' with { type: 'json' }
import About from './locales/en/about.json' with { type: 'json' }
import Projects from './locales/en/projects/index.json' with { type: 'json' }
import Contact from './locales/en/contact.json' with { type: 'json' }
import commonFr from './locales/fr/common.json' with { type: 'json' }
import homeFr from './locales/fr/home.json' with { type: 'json' }
import aboutFr from './locales/fr/about.json' with { type: 'json' }
import projectsFr from './locales/fr/projects/index.json' with { type: 'json' }
import contactFr from './locales/fr/contact.json' with { type: 'json' }

const english = { common, Home, About, Projects, Contact }
const french = {
  common: commonFr,
  Home: homeFr,
  About: aboutFr,
  Projects: projectsFr,
  Contact: contactFr,
} satisfies typeof english
export const resources = { 'en-CA': english, 'fr-CA': french } satisfies Record<
  Language,
  typeof english
>
