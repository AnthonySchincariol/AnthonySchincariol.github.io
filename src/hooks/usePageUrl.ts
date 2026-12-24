import { useTranslation } from 'react-i18next'
import { detectLanguage } from '../i18n/language'
import { pageUrl } from '../links'
import type { Page } from '../routes'

export function usePageUrl() {
  const { i18n } = useTranslation()
  const language = detectLanguage([i18n.language])
  return (page: Page) => pageUrl(page, language)
}
