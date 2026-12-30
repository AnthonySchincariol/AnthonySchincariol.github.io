import { useTranslation } from 'react-i18next'
import { isLanguage, languages, rememberLanguage } from '../i18n/language'
import { resources } from '../i18n/resources'
import { pageUrl } from '../links'
import type { Page } from '../routes'
import './LanguageSwitcher.css'

export function LanguageSwitcher({ current }: { current: Page }) {
  const { t, i18n } = useTranslation()
  return (
    <select
      className="language-switcher"
      aria-label={t('switchLanguage')}
      value={i18n.language}
      autoComplete="off"
      onChange={(event) => {
        const next = event.currentTarget.value
        if (!isLanguage(next) || next === i18n.language) return
        rememberLanguage(next)
        const fragment = current === 'Home' ? location.hash || '' : ''
        window.location.assign(pageUrl(current, next) + fragment)
      }}
    >
      {languages.map((language) => (
        <option key={language} value={language} lang={language}>
          {resources[language].common.languageName}
        </option>
      ))}
    </select>
  )
}
