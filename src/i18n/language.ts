export const languageKey = 'portfolio.language'
export const languages = ['en-CA', 'fr-CA', 'es-ES'] as const
export type Language = (typeof languages)[number]

export function isLanguage(value: unknown): value is Language {
  return languages.some((language) => language === value)
}

export function detectLanguage(preferences: readonly string[]): Language {
  for (const preference of preferences) {
    const language = preference.split('-')[0].toLowerCase()
    const match = languages.find((locale) => locale.startsWith(language + '-'))
    if (match) return match
  }
  return 'en-CA'
}

export function initialLanguage(): Language {
  const requested = document.documentElement.dataset.routeLanguage
  if (isLanguage(requested)) return requested
  if (requested === 'auto') {
    // Only a fresh visit negotiates language. The rendered root is English.
    const [navigation] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
    if (navigation?.type === 'back_forward' || navigation?.type === 'reload') return 'en-CA'
    if (document.referrer && new URL(document.referrer).origin === location.origin) return 'en-CA'
  }
  try {
    const saved = localStorage.getItem(languageKey)
    if (isLanguage(saved)) return saved
  } catch {
    // Browsers can block storage.
  }
  return detectLanguage(navigator.languages.length ? navigator.languages : [navigator.language])
}

export function rememberLanguage(language: Language) {
  try {
    localStorage.setItem(languageKey, language)
  } catch {
    // Localized URLs still carry the language when storage is unavailable.
  }
}
