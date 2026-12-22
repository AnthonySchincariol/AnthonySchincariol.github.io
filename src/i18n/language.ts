export const languageKey = 'portfolio.language'
export type Language = 'en-CA' | 'fr-CA'

export function detectLanguage(preferences: readonly string[]): Language {
  for (const preference of preferences) {
    const language = preference.split('-')[0].toLowerCase()
    if (language === 'fr') return 'fr-CA'
    if (language === 'en') return 'en-CA'
  }
  return 'en-CA'
}

export function initialLanguage(): Language {
  try {
    const saved = localStorage.getItem(languageKey)
    if (saved === 'en-CA' || saved === 'fr-CA') return saved
  } catch {
    // Browsers can block storage.
  }
  return detectLanguage(navigator.languages.length ? navigator.languages : [navigator.language])
}

export function rememberLanguage(language: Language) {
  try {
    localStorage.setItem(languageKey, language)
  } catch {
    // Switching still works on the current page when storage is unavailable.
  }
}
