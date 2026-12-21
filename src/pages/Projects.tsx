import { pageUrl } from '../links'
export function Projects() {
  return (
    <>
      <div className="label">Portfolio</div>
      <h1>
        Projects<span>.</span>
      </h1>
      <p>I’m preparing write-ups about what I’ve built and how it works. Check back soon.</p>
      <div className="actions">
        <a className="primary" href={pageUrl('Home')}>
          Back home <span aria-hidden="true">→</span>
        </a>
      </div>
    </>
  )
}
