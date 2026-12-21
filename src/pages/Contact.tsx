import { pageUrl } from '../links'
export function Contact() {
  return (
    <>
      <div className="label">Say hello</div>
      <h1>
        Contact<span>.</span>
      </h1>
      <p>I’ll add my email and LinkedIn profile here soon.</p>
      <div className="actions">
        <a className="primary" href={pageUrl('Home')}>
          Back home <span aria-hidden="true">→</span>
        </a>
      </div>
    </>
  )
}
