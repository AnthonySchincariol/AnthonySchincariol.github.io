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

The [experimental homepage](docs/home-experiment.md) runs a trained pair of agents in the browser. Its model files are static and independent of the Hub.

### Localized page delivery

Vite calls `scripts/generate-pages.ts` to render `templates/page.html` into the ignored `.generated/` directory. The generator and React share the translations in `src/i18n/resources.ts`. Restart Vite after changing the template, routes or translations to regenerate the HTML. The production build goes to `dist/`.

`src/routes.ts` maps stable page IDs to directories relative to the deployment base. All three languages share the same TSX entry and React page. Each URL serves its own HTML document, so direct loads and refreshes work without a router or fallback rewrite.

| Page ID  | en-CA        | fr-CA           | es-ES            | Entry under src/entries/ |
| -------- | ------------ | --------------- | ---------------- | ------------------------ |
| Home     | `/`          | `/fr/`          | `/es/`           | home.tsx                 |
| About    | `/about/`    | `/fr/a-propos/` | `/es/objetivo/`  | about.tsx                |
| Projects | `/projects/` | `/fr/projets/`  | `/es/proyectos/` | projects.tsx             |
| Contact  | `/contact/`  | `/fr/contact/`  | `/es/contacto/`  | contact.tsx              |

The native language dropdown lists English, Français and Español using each locale’s own `common.languageName`. The generator and dropdown iterate over `languages` in `src/i18n/language.ts`. The typed route and resource maps require every supported locale. Spanish (Spain) translations live in `src/i18n/locales/es/` and generate four entries in `.generated/es/`.

Use `usePageUrl()` for links in React, `pageUrl(page, language)` for a specific locale and `siteUrl()` for public assets. All respect Vite’s base. With `/portfolio/`, switching languages on `/portfolio/about/` opens `/portfolio/fr/a-propos/`.

- Each entry declares its language in `data-route-language`. Explicit routes override browser and storage preferences. Only the switcher saves a preference in `portfolio.language` and navigates to the equivalent page.
- The default entry uses `auto`. On a fresh visit it checks the saved choice, then browser preferences, then Canadian English. On a first visit, French and Spanish browser preferences lead to `/fr/` and `/es/` using `location.replace`. All Spanish variants use Spain Spanish (`es-ES`). Same-origin links to the root, reloads and history traversal keep English home available without changing the saved choice.
- Each built document includes a localized `lang`, title and description, its own absolute canonical URL and reciprocal `hreflang` links for all three locales. The generator combines the GitHub Pages origin with Vite’s `%BASE_URL%` and the route. Update the origin in the generator and metadata test if the public domain changes.

### Translation checks and formatting

Keep interpolation names consistent across languages. Translators can reorder variables. Use i18next plural suffixes for the categories returned by `Intl.PluralRules` for each locale. For example, Canadian French and Spanish cardinal counts require `_one`, `_many` and `_other`. Use `formatDate` and `formatNumber` from `src/i18n/format.ts` with the active i18n language.

### Planned project details

Use the same stable slug in the catalog, directory and entry module. A future `projects/{slug}/index.html` entry will load `src/entries/projects/{slug}.tsx` and its own detail component. The gallery and detail pages will share a project sidebar.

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

### Local setup

For development and full local validation, install Node.js 24, [uv](https://docs.astral.sh/uv/getting-started/installation/) and the [Gitleaks CLI](https://github.com/gitleaks/gitleaks#installing). With nvm, run `nvm install` once and `nvm use` in each new shell to select the version in `.nvmrc`.

After cloning, run these commands from the repository root:

```sh
npm ci
uv sync --locked
npx playwright install --with-deps chromium --only-shell
```

Run `npm run dev` to start Vite. Use `npm run build` followed by `npm run preview` to inspect `dist/`. Only Node.js and npm are needed to develop and build the site.

Run `./scripts/validate.sh` for the security scans, clean npm install, audit, quality checks, tests and both deployment bases. It needs network access for scanner rules and npm. Gitleaks runs separately from Python. The script runs Semgrep through `uv run --locked` without requiring shell activation.

`uv sync --locked` creates or updates the ignored `.venv/` using `.python-version`, `pyproject.toml` and `uv.lock`. Repeat it after pulling Python dependency changes. Use `uv add --dev <package>` or `uv remove --dev <package>` for Python validation tools and commit the updated manifest and lockfile together.

### Optional local review

The optional `scripts/review.py` wrapper requires a separate local_LLM checkout, its configured models and the LM Studio or Bionic CLI (`lms`). Set `LOCAL_REVIEW_DIR` to the checkout root if it differs from `../../local_LLM/local_LLM` relative to this repository. Development, builds and CI work without it.

Run `uv run --locked python scripts/review.py --help` for presets. Use `code-diff` for local changes. Add `--dry-run` to preview scope without running validation, loading models or writing reports. Each real run uses a fresh, ignored subdirectory of `.ai-reviews/`.

Running `uv run --locked python scripts/review.py security-full security-deep` shares one `./scripts/validate.sh` run. This includes `npm ci`, which replaces `node_modules/`, and rebuilds generated output. The wrapper saves combined output and exit status in `validation.log` and `validation.exit`. To reuse those files without rerunning validation, add `--validation-dir .ai-reviews/<run>` only when the checkout still matches. A failed check still reaches the reviewer and real runs exit nonzero. Keep logs private and verify findings against the source and tests.

### Pull requests and deployment

Use GitHub Flow. Branch from main, implement one acceptance slice, open a pull request and review the diff. CI runs `npm ci`, then the npm scripts `typecheck`, `lint`, `format:check`, `test` (Vitest run), `build` and `test:e2e` (Playwright against the build). Install browser dependencies before the last step.

Select GitHub Actions as the Pages source. Use base / for an account site or /{repository}/ for a project site. Verify the intended base before publishing. On pushes to main, repeat validation and deploy dist/ only after success. Restrict Pages write and OIDC permissions to the deployment job.

[Vite multi-page builds](https://vite.dev/guide/build.html#multi-page-app) · [GitHub Pages deployment](https://vite.dev/guide/static-deploy.html#github-pages)

### Local verification

Run `npm run typecheck`, `npm run lint`, `npm run format:check` and `npm test`. Use `npm run format` to apply formatting. After `npm run build`, run `npm run test:e2e` for the account site at `/`. On macOS or Linux, `npm run test:prefix` builds a separate copy in `dist-prefix/` and repeats the browser tests under `/portfolio/`. Leave `VITE_HUB_URL` unset for the shell tests. The launcher stays disabled until the availability contract is implemented.

Both Playwright runs cover desktop and mobile navigation, direct loads, language switching, refresh, Back and saved preferences. The metadata suite disables JavaScript to verify the generated HTML before React runs.

## Copyright notice

Copyright © 2026 Anthony Schincariol.
All rights reserved.

This repository is publicly available for educational
review and professional portfolio purposes.

No additional permission is granted to reproduce,
redistribute, or modify this work without prior
written consent.
