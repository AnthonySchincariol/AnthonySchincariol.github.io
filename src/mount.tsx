import i18n from './i18n'
import { pageUrl, type Page } from './links'
import { detectLanguage } from './i18n/language'
import { StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { Layout, type LayoutVariant } from './components/Layout'
import './styles/global.css'

export function mount(current: Page, content: ReactNode, options?: { layout?: LayoutVariant }) {
  const language = detectLanguage([i18n.language])
  if (document.documentElement.dataset.routeLanguage === 'auto' && language !== 'en-CA') {
    window.location.replace(pageUrl(current, language) + location.search + location.hash)
    return
  }
  const root = document.getElementById('root')
  if (!root) throw new Error('Missing page mount point')
  createRoot(root).render(
    <StrictMode>
      <Layout current={current} layout={options?.layout}>
        {content}
      </Layout>
    </StrictMode>,
  )
}
