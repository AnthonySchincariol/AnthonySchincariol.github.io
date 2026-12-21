import { pageUrl } from '../links'
export function About() {
  return (
    <>
      <div className="label">Background</div>
      <h1>
        About me<span>.</span>
      </h1>
      <p>My experience, education and résumé will be available here soon.</p>
      <div className="actions">
        <a className="primary" href={pageUrl('Projects')}>
          View projects <span aria-hidden="true">→</span>
        </a>
      </div>
    </>
  )
}
