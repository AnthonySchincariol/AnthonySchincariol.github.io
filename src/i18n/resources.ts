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

import commonEs from './locales/es/common.json' with { type: 'json' }
import homeEs from './locales/es/home.json' with { type: 'json' }
import aboutEs from './locales/es/about.json' with { type: 'json' }
import projectsEs from './locales/es/projects/index.json' with { type: 'json' }
import contactEs from './locales/es/contact.json' with { type: 'json' }

const english = { common, Home, About, Projects, Contact }
const french = {
  common: commonFr,
  Home: homeFr,
  About: aboutFr,
  Projects: projectsFr,
  Contact: contactFr,
} satisfies typeof english
const spanish = {
  common: commonEs,
  Home: homeEs,
  About: aboutEs,
  Projects: projectsEs,
  Contact: contactEs,
} satisfies typeof english
export const resources = { 'en-CA': english, 'fr-CA': french, 'es-ES': spanish } satisfies Record<
  Language,
  typeof english
>
