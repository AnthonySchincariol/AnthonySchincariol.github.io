import { pageUrl } from '../links'
export function Home() {
  return (
    <>
      <div className="label">Hello, world!</div>
      <h1>
        I’m Anthony<span>.</span>
      </h1>
      <p>Welcome to my little corner of the web. Explore my projects and get to know me.</p>
      <div className="actions">
        <a className="primary" href={pageUrl('Projects')}>
          View projects <span aria-hidden="true">→</span>
        </a>
        <a href={pageUrl('About')}>About me</a>
      </div>
    </>
  )
}
