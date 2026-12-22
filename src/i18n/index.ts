import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { initialLanguage } from './language'
import common from './locales/en/common.json'
import Home from './locales/en/home.json'
import About from './locales/en/about.json'
import Projects from './locales/en/projects/index.json'
import Contact from './locales/en/contact.json'
import commonFr from './locales/fr/common.json'
import homeFr from './locales/fr/home.json'
import aboutFr from './locales/fr/about.json'
import projectsFr from './locales/fr/projects/index.json'
import contactFr from './locales/fr/contact.json'

const english = { common, Home, About, Projects, Contact }
const french = {
  common: commonFr,
  Home: homeFr,
  About: aboutFr,
  Projects: projectsFr,
  Contact: contactFr,
} satisfies typeof english
export const resources = { 'en-CA': english, 'fr-CA': french }

void i18n.use(initReactI18next).init({
  resources,
  lng: initialLanguage(),
  fallbackLng: 'en-CA',
  load: 'currentOnly',
  defaultNS: 'common',
  ns: Object.keys(english),
  interpolation: { escapeValue: false },
})
export default i18n
