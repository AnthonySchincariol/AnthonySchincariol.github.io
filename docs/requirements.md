# Portfolio delivery plan

Recruiters should find qualifications quickly, engineers should be able to inspect individual projects, and activity participants should have one obvious launch point. Deliver in order, with each milestone small enough to review independently.

## Localization requirements for every milestone

- Use the existing i18next and react-i18next setup in `src/i18n/`. Whenever you add or change user-facing text, provide Canadian English (`en-CA`) and Canadian French (`fr-CA`) translations in the same change.
- Cover all visible text, including navigation, controls, captions, tooltips, loading states and user-facing errors. Also translate accessibility labels, image descriptions, page titles and meta descriptions. Internal code, logs and developer-only errors may remain in English.
- Add matching keys under `src/i18n/locales/en/` and `src/i18n/locales/fr/`. Use `common.json` for shared text and the corresponding page or project JSON file for specific content. Use typed translation keys in components instead of hard-coded copy.
- Respect the browser’s preferred language on first visit and preserve the visitor’s explicit choice across pages and reloads. Verify changed content in both languages on desktop and mobile, and run `npm test` to check translation coverage.

## 1. Site shell and delivery

- Home, About, Projects and Contact open directly and survive refresh under the configured Pages base. Test a nested path under a repository prefix before release.
- At 375 px and 1440 px, the dark layout has no horizontal overflow. All navigation works by keyboard with visible focus. Mobile menus expose their expanded state.
- Custom animations run only on desktop with a fine pointer and hover, and stop under reduced-motion preferences. Content remains accessible without animation.
- A failed validation blocks deployment. A pull request never publishes. A passing main build deploys the tested artifact.

## 2. Professional content

- The scrolling homepage introduces the owner, summarizes experience and links featured work directly to detail pages.
- About presents verified work history, education and any supplied certifications. The download opens a valid, public-safe PDF.
- Contact opens the intended email address and LinkedIn profile. Confirm both destinations and the resume before release.

## 3. Project browsing

- Show a scrollable gallery with one manually composed card per published project. Featured work can use a larger layout. Full descriptions appear on dedicated pages.
- From the gallery or any detail page, reach any project via the sidebar without scrolling past other descriptions. On mobile, expose the same links in a collapsible menu.
- Every card and corresponding sidebar link resolve to the same unique URL. Highlight the current project and provide a return to the gallery. Test a direct refresh, switching projects and browser Back with at least two projects.
- Each detail page explains the problem, contribution and result. Link public repositories directly. Clearly label private work and omit restricted materials.
- Verify catalog, cards and built project routes agree. Keep unrelated project videos and demo code out of the initial gallery load.

## 4. Demonstrations

- Add a captioned, user-controlled demonstration video, an interactive SVG architecture diagram with a text equivalent and a lightweight browser simulation with pause and reset, where relevant.
- Verify keyboard access, mobile sizing and reduced motion. Load heavy media on demand. The portfolio and local demos work with the home server disconnected.

## 5. Activity Hub

- In the initial shell, show one disabled Activity Hub control with a visible explanation when no URL is configured. Make no network request in that state.
- Later, propose GET /health on the configured HTTPS Hub origin returning JSON with a boolean online field. Agree on this contract and allow browser reads from the portfolio origin before enabling integration.
- Check on demand. Enable launch only after a valid positive response. Explicit offline status displays an offline warning. Timeout, malformed data and network failures display “Unable to verify availability” with retry. Test these cases using mocks.
- Launch the Hub in one destination without room or admin credentials. Room selection and QR generation stay on the Hub. Verify portfolio navigation still works during a server outage.
