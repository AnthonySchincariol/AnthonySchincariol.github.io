import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { initialLanguage } from './language'
import { resources } from './resources'

void i18n.use(initReactI18next).init({
  resources,
  lng: initialLanguage(),
  fallbackLng: 'en-CA',
  load: 'currentOnly',
  defaultNS: 'common',
  ns: Object.keys(resources['en-CA']),
  interpolation: { escapeValue: false },
})
export default i18n
