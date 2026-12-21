import { pageUrl } from '../links'
export function Footer() {
  return (
    <footer>
      <div className="wrap">
        <span>© {new Date().getFullYear()} Anthony</span>
        <a href={pageUrl('Contact')}>
          Get in touch <span aria-hidden="true">↗</span>
        </a>
      </div>
    </footer>
  )
}
