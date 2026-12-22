import { useTranslation } from 'react-i18next'
import { rememberLanguage } from '../i18n/language'
import './LanguageSwitcher.css'

export function LanguageSwitcher() {
  const { t, i18n } = useTranslation()
  const next = i18n.language === 'fr-CA' ? 'en-CA' : 'fr-CA'
  return (
    <button
      type="button"
      className="language-switcher"
      aria-label={t('switchLanguage')}
      title={t('switchLanguage')}
      onClick={() => {
        rememberLanguage(next)
        void i18n.changeLanguage(next)
      }}
    >
      <svg
        aria-hidden="true"
        width="18"
        height="18"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      >
        <circle cx="10" cy="10" r="9" />
        <ellipse cx="10" cy="10" rx="4" ry="9" />
        <path d="M1 10h18" />
      </svg>
      {t('switchCode')}
    </button>
  )
}
