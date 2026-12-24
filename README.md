# Personal Website

The portfolio is a React multi-page site built for GitHub Pages. You can access it at [anthonyschincariol.github.io/](https://anthonyschincariol.github.io/) The site shell is implemented. Professional content, project details and Hub integration are planned. See [requirements and acceptance criteria](docs/requirements.md) for the release sequence and [AGENTS.md](AGENTS.md) for collaboration rules.

## Architecture

Visitors can browse the entire portfolio while the home server is off. Node.js runs development tools and builds the site. GitHub Pages serves the resulting HTML, CSS, JavaScript and assets.

| Repository                 | Tier           | Responsibility                                                                                                                    |
| -------------------------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| personal-website           | Presentation   | Public portfolio, project details, demos and one Activity Hub launcher                                                            |
| activity-platform (future) | Presentation   | Host the participant and admin interfaces locally, including room QR codes                                                        |
| activity-platform          | Application    | Expose a public availability endpoint and separate authorized activity APIs through ngrok. Own sessions, roles and activity rules |
| activity-platform          | Data, optional | Persist state only when needed. Only the application accesses storage                                                             |

The portfolio has two connections to the platform. A browser request checks public availability. A normal link takes visitors to the Hub. The Hub UI communicates with its own API over HTTPS, with WebSockets available for live events if needed. No session data passes through the portfolio.

### Page delivery

Vite calls `scripts/generate-pages.ts` before serving or building the site. It renders `templates/page.html` into the ignored `.generated/` directory using the paths in `src/routes.ts` and the same `src/i18n/resources.ts` translations as React. Edit the template or resources and restart Vite to regenerate the entries. Each locale shares the TSX modules listed below. The public build still goes to `dist/`.

Direct localized URLs select the page language. On a fresh visit to the site root, the saved choice takes priority over browser preferences, with Canadian English as fallback. The switcher saves the choice and navigates to the equivalent page. Each module imports its page and the shared mount helper. React renders the content in the browser. Standard anchors support direct loads, refreshes and browser history without a router or fallback rewrite.

| HTML entry                 | Module under src/entries/ | Page under src/pages/                                                                |
| -------------------------- | ------------------------- | ------------------------------------------------------------------------------------ |
| index.html                 | home.tsx                  | Home.tsx composes the scrolling introduction, professional summary and featured work |
| about/index.html           | about.tsx                 | About.tsx covers experience, education, certifications and the PDF                   |
| projects/index.html        | projects.tsx              | Projects.tsx arranges hand-authored cards with varied emphasis                       |
| projects/{slug}/index.html | projects/{slug}.tsx       | projects/{slug}.tsx owns one project's narrative, repository link, media and demos   |
| contact/index.html         | contact.tsx               | Contact.tsx provides email and LinkedIn links                                        |

Use the same stable slug in the catalog, directory and entry module. A project entry imports only its own detail component. The gallery and all detail pages share a project sidebar. Standard site navigation stays available throughout.

### Supporting files

| Path                                            | Responsibility                                                                                 |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| src/mount.tsx                                   | Use createRoot from react-dom/client to mount the page inside Layout and import global CSS     |
| src/components/Layout.tsx                       | Compose navigation, main landmark and footer. Include ProjectNav on project routes             |
| src/components/Navbar.tsx                       | Site links, mobile menu, active page and one Hub control                                       |
| src/components/Footer.tsx                       | Shared footer with contact shortcut                                                            |
| src/projects/catalog.ts                         | Ordered typed project IDs and display names for quick links. No automatic card layouts         |
| src/components/ProjectNav.tsx                   | Render all project links, current selection, gallery return link and compact mobile disclosure |
| src/components/ProjectCard.tsx                  | Accept custom children and a catalog ID. Use the shared link builder for the destination       |
| src/links.ts                                    | Build site and project URLs using import.meta.env.BASE_URL, including public assets            |
| src/styles/variables.css                        | Dark palette, typography, spacing and focus tokens                                             |
| src/styles/global.css                           | Import tokens and define baseline typography, layout and motion rules                          |
| src/components/{Name}.css                       | Colocated, scoped-by-class component styles where needed                                       |
| src/assets/                                     | Imported icons and optimized images referenced by components                                   |
| public/favicon.svg, public/resume.pdf           | Provide the site icon and downloadable resume                                                  |
| public/media/{slug}/                            | Optional project video, captions and poster files                                              |
| src/demos/{slug}.tsx                            | Later, isolate interactive SVG or Canvas logic and clean up listeners and animation frames     |
| src/components/ActivityHubButton.tsx            | Display availability, explanation and launch or retry action                                   |
| src/hooks/useServerStatus.ts                    | Later, manage loading, retry and cancellation with React hooks                                 |
| src/services/serverStatus.ts                    | Later, fetch and validate public health responses with a timeout                               |
| .env.example                                    | Later, document the optional public VITE_HUB_URL                                               |
| package.json, package-lock.json                 | Define scripts, engines and dependencies, then lock exact resolutions                          |
| vite.config.ts                                  | Register React plugin, HTML inputs and deployment base                                         |
| tsconfig.json                                   | Strict browser TypeScript and TSX checks with no emitted files                                 |
| eslint.config.js, .prettierrc                   | Configure type-aware linting, React hooks rules and formatting                                 |
| .gitignore                                      | Exclude dependencies, builds, local environment files and test reports                         |
| vitest.config.ts, tests/setup.ts                | Configure jsdom and register DOM matchers and cleanup                                          |
| tests/links.test.ts, tests/serverStatus.test.ts | Verify nested paths and later mock status responses and failures                               |
| tests/ProjectNav.test.tsx                       | Exercise current selection and keyboard behaviour                                              |
| playwright.config.ts, e2e/portfolio.spec.ts     | Serve the production build and test desktop and mobile journeys                                |
| .github/workflows/pages.yml                     | Validate pull requests and main, then publish the verified main artifact                       |

## Toolchain

Use a supported Node.js LTS compatible with the selected Vite version. Pin the same major in package.json and CI. Install with npm and commit the lockfile.

| Use                      | npm packages                                                                                                        |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| Browser runtime          | react, react-dom                                                                                                    |
| Build and types          | vite, @vitejs/plugin-react, typescript, @types/react, @types/react-dom, @types/node                                 |
| Quality                  | eslint, @eslint/js, typescript-eslint, eslint-plugin-react-hooks, globals, prettier, eslint-config-prettier         |
| Unit and component tests | vitest, jsdom, @testing-library/react, @testing-library/dom, @testing-library/user-event, @testing-library/jest-dom |
| Browser tests            | @playwright/test                                                                                                    |

Use native CSS, TypeScript, SVG, Canvas, Fetch and browser animation APIs. No router or QR dependency is needed.

## Workflow

Use `nvm install` and `nvm use` for the pinned Node.js 24 release. Run `npm ci` from a clean checkout and `npm run dev` for local development. Use `npm run build` followed by `npm run preview` to inspect dist/. Install Playwright browsers with `npx playwright install --with-deps chromium --only-shell` before browser tests.

Use GitHub Flow. Branch from main, implement one acceptance slice, open a pull request and review the diff. CI runs `npm ci`, then the npm scripts `typecheck`, `lint`, `format:check`, `test` (Vitest run), `build` and `test:e2e` (Playwright against the build). Install browser dependencies before the last step.

Select GitHub Actions as the Pages source. Use base / for an account site or /{repository}/ for a project site. Verify the intended base before publishing. On pushes to main, repeat validation and deploy dist/ only after success. Restrict Pages write and OIDC permissions to the deployment job.

[Vite multi-page builds](https://vite.dev/guide/build.html#multi-page-app) · [GitHub Pages deployment](https://vite.dev/guide/static-deploy.html#github-pages)

### Local verification

Run `npm run typecheck`, `npm run lint`, `npm run format:check` and `npm test`. Use `npm run format` to apply formatting. After `npm run build`, run `npm run test:e2e` for the account site at `/`. On macOS or Linux, `npm run test:prefix` builds a separate copy in `dist-prefix/` and repeats the browser tests under `/portfolio/`. Leave `VITE_HUB_URL` unset for the shell tests. The launcher stays disabled until the availability contract is implemented.

## Copyright notice

Copyright © 2026 Anthony Schincariol.
All rights reserved.

This repository is publicly available for educational
review and professional portfolio purposes.

No additional permission is granted to reproduce,
redistribute, or modify this work without prior
written consent.
