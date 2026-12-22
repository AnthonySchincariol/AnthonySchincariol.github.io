import './i18n'
import { StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { Layout } from './components/Layout'
import type { Page } from './links'
import './styles/global.css'
export function mount(current: Page, content: ReactNode) {
  const root = document.getElementById('root')
  if (!root) throw new Error('Missing page mount point')
  createRoot(root).render(
    <StrictMode>
      <Layout current={current}>{content}</Layout>
    </StrictMode>,
  )
}
