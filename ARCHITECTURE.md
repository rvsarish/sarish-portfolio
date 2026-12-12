# ARCHITECTURE.md — sarish-portfolio (combined)

This is the repo's **single** architecture and status document: what the app
is, the aim, the idea, the tech stack, what is done, warnings, and pending
work. When this document and the source code disagree, the source wins and
this document has a bug.

---

## 1. What this is

A single-page, static personal portfolio site (React + Vite + TypeScript)
deployed to GitHub Pages. One page, no router, no backend, no CMS, no
database, no API, no auth. Content changes only when the owner edits a file
and pushes. Traffic is ~3,000 visits/month (~0.05 req/s) — that number is the
entire justification for having no backend.

**30-second success condition:** a visitor can state the person's name, role,
and current employer. The hero carries name, role, employer, and location above
the fold at 390 px width.

## 2. The aim

Ship a correct, tested, fast, accessible personal site that:

- loads with a small critical path (performance budget below),
- works fully on keyboard and with `prefers-reduced-motion`,
- deploys itself on push to `main` with zero manual steps,
- and can be forked by a stranger who edits **one config file and one content
  file** to get their own correctly-branded site — now enforced by tests.

Explicit non-goals: no comments section, no contact-form backend, no
consent-banner analytics, no A/B testing, no SSR, no i18n, no theme toggle
beyond `prefers-color-scheme`. Each adds a failure mode disproportionate to a
personal site.

## 3. The idea / vision

> A stranger clones this repo, edits exactly one configuration file and one
> content file, and ships a correct, tested, legally-unencumbered site under
> their own name and URL — without reading any component code.

The v2 plan exists to serve that sentence. Anything that does not is out of
scope. The fork contract is implemented and enforced (see §7).

## 4. Tech stack

| Layer | Choice |
|---|---|
| UI | React 19 |
| Language | TypeScript 6 (strict) |
| Build | Vite 7 (`@vitejs/plugin-react`) |
| Tests | Vitest 5 + React Testing Library (jsdom + node environments) |
| Lint | ESLint 10 (typescript-eslint, react-hooks, react-refresh) |
| Node | ≥ 22 (pinned by `.nvmrc`) |
| Hosting | GitHub Pages, deployed by GitHub Actions on push to `main` |
| Runtime deps | React + ReactDOM only — nothing else |
| Fonts | Self-hosted woff2 in `public/fonts/` (SIL OFL 1.1) — no third-party requests |

Base path follows `src/site.config.ts`: `/` locally, `/sarish-portfolio/`
under GitHub Actions (`GITHUB_REPOSITORY` resolves owner/repo automatically).
There is deliberately no router, no state library, no CSS framework, no
validation library.

## 5. What is done (v1 + v2 implementation)

**v1:** React + Vite + TypeScript; widget- and content-driven sections;
reusable UI components; design tokens; reduced-motion support; accessible
navigation with a keyboard trap in the mobile menu; scroll reveals; Canvas 2D
effects (`PrincipleCompass`, `PointerGlow`); build-time metadata with escaped
substitution and JSON-LD; tests, linting, typechecking; GitHub Pages CI/CD.

**v2 (implemented, verified by tests):**

- **Fork contract** — `src/site.config.ts` (L0) holds owner, repository,
  base, siteUrl; every value resolves env var first (`GITHUB_REPOSITORY`,
  `SITE_BASE`, `SITE_URL`), literal default second. Content lives in
  `src/data/data.ts` (L1), schema in `src/content.ts` (L2, with optional
  `profile.country`). `metadata.url` derives from config, not a literal.
- **Build-generated deployment files** — `sitemap.xml`, `robots.txt`,
  `site.webmanifest` are emitted by a Vite plugin from config + content;
  the checked-in `public/` copies are local-dev fallbacks.
- **Noscript links de-hardcoded** — `%SITE_GITHUB%` / `%SITE_LINKEDIN%`
  placeholders resolved from content.
- **Fork-safe tests** — no test asserts the author's identity (T-1).
- **Build-integration tests (T-4)** — build via Vite's Node API, assert
  artifact set, base-path prefixes, sitemap/robots/manifest URLs, no
  unresolved placeholders.
- **Fork-simulation test (T-6)** — build as `stranger/their-repo`, assert
  the output carries no upstream deployment identity.
- **Test gaps closed** — section numbering, CopyCard clipboard fallback,
  TiltCard throttle/reset/touch, Header Escape/Tab-wrap/scroll, scroll
  reveal observer semantics, `useReducedMotion` media tracking.
- **Self-hosted fonts** — latin + latin-ext woff2 subsets (281 KB raw,
  lazily fetched per unicode-range, `font-display: swap`), replacing the
  third-party Google Fonts requests. Zero blocking third-party requests.
- **Bundle split at the canvas boundary** — `PrincipleCompass` and
  `PointerGlow` load as lazy chunks behind `Suspense`.
- **CI gates** — bundle-budget gate (`scripts/check-budget.mjs`) and
  link-check gate (`scripts/check-links.mjs`) run in `npm run check`; CI
  adds the link gate explicitly.
- **`public/404.html`** — sessionStorage-guarded one-shot reload for
  stale-`index.html` 404s (loop-safe, with a manual-link fallback).
- **Post-deploy smoke check** — the deploy workflow asserts HTTP 200 and
  that the served HTML references the exact bundle hash it built.
- **Repo hygiene** — MIT `LICENSE`, `README.md` (with the fork how-to),
  `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `CHANGELOG.md`,
  `.nvmrc`, `.editorconfig`, Dependabot (npm + actions), issue/PR templates.
- **Canvas palette** — `src/shared/palette.ts` is the single canvas colour
  source, parity-tested against `tokens.css` (R-9).

### Current measurements (real `npm run build`, gzip -9)

| Asset | Budget | Actual |
|---|---|---|
| index.html | ≤ 4 KB | 2.27 KB |
| JavaScript | ≤ 100 KB | **86.16 KB** (lazy chunks excluded from first paint) |
| CSS | ≤ 15 KB | 8.83 KB |
| Images (in-page) | ≤ 40 KB | 13.42 KB |
| Fonts directory | ≤ 512 KB raw | 281.62 KB (lazy, non-blocking) |
| Critical path html+js+css | ≤ 250 KB | **97.26 KB** |

Zero blocking third-party runtime requests. 60 tests across 11 files.

**Decided against:** splitting `ui.tsx` into `src/ui/` per-component files —
purely cosmetic at current size, and the Header focus-trap is already
test-isolated. `styles.css` split by ownership — same reasoning; revisit only
if section-owned styles churn. `data.ts` split into per-section files — the
237-line single file remains easier to hand-edit.

## 6. How to edit content

Edit **`src/data/data.ts`** — the single source for page copy, nav labels,
links, contact details, metadata, section entries, and accessibility wording.

- Change emphasis via `headingEmphasis`, `leadEmphasis`, or `accent`. Text is
  not interpreted as HTML.
- Replace a logo by overwriting the PNG in `src/assets/` (same filename). A new
  filename needs its own static reference:
  `new URL('../assets/your-image.png', import.meta.url).href`.
- Contact methods live in `contact.methods`; omit `href` for click-to-copy.
- `icon`, `variant`, `logoInk`, `current`, and `intern` are
  presentation/structure options, not prose. Keep at least one principle.
- Run `npm run dev` to preview (hot reload), then `npm run check` before
  pushing. The live site updates only after GitHub Actions deploys the push.

## 7. The fork contract (implemented)

Edit exactly two things:

1. **`src/site.config.ts`** — `owner`, `repository` (or set `GITHUB_REPOSITORY`
   in CI, which GitHub Actions does automatically), `base`, `siteUrl`.
2. **`src/data/data.ts`** — all content.

Then `npm ci && npm run check` must be green — if any test fails, the test is
wrong, not the fork (T-1 guarantees this: tests assert structure, not
identity). The fork-simulation test (T-6) is the executable proof: it builds
as a stranger and asserts no upstream identity leaks into the output.

Rendered art (favicons, og-image, `src/assets/*.png` logos) is binary and
replaced by hand — documented, not silent. A custom domain needs `SITE_URL`
in CI (an env var, not a file edit).

## 8. Warnings and notes

- **`index.html` must never be cached long-term.** It is the only unhashed
  file; cached HTML requesting deleted bundles breaks the site with 404s that
  look like a server outage. `public/404.html` mitigates: a
  sessionStorage-guarded reload — an unguarded redirect loop is worse than
  the 404.
- **Subpath asset bug class:** hardcoded `/assets/x.png` works at localhost
  but breaks under `github.io/repo/`. Keep the `new URL(...)` form; the
  build-integration test catches a regression.
- **Deep links 404 on Pages** (no rewrite rules) — hence one page with
  in-page anchors, and `404.html` recovers them. Any future router mandates
  testing deep URLs directly.
- **Focus-trap rule:** a `visibility: hidden` element silently refuses
  `focus()`. Defer the call by at least two animation frames with a timer
  fallback; cleanup must cancel both. Pinned by the ui tests.
- **Statelessness:** any preference surviving a reload goes in `localStorage`
  or the URL — never a cookie, and never a request.
- **Over-engineering guard:** load balancers, replication, queues, rate
  limiting etc. have no referent here. Porting them is the over-engineering
  the methodology warns against.
- **Never added:** Three.js, React Three Fiber, GSAP, Framer Motion,
  scroll-linked 3D scenes, payment visualisations, a CMS, SSR, a server.
- **Non-verifiable links:** LinkedIn (HTTP 999) and LeetCode (HTTP 403)
  reject non-browser clients; the link gate skips them with documented
  reasons. Verify those by hand after editing.
- **The link gate checks the *source* destinations, not the live site.** A
  commit's own canonical URL 404s until deployed — expected, excluded.
- **Node quirk:** a `/` inside a regex literal containing `://` breaks Node's
  parser; escape as `\/` in `.mjs` scripts (see `scripts/check-links.mjs`).
- **Scale thresholds (pre-decided):** a second real case-study page → add a
  router only then; non-technical forkers → JSON/YAML content with build-time
  validation; a needed backend → stop and re-evaluate from scratch.

### Normative rules (condensed)

- **R-1** Visitor copy lives only in content files; never hardcode a name,
  role, employer, or location in a component.
- **R-2** Deployment facts (URL, owner, repo, base path) live only in
  `site.config.ts`.
- **R-3** Never invent content; an unknown fact is an omitted optional field.
- **R-4** Content edits never touch component code, and vice versa.
- **R-5** Every external URL is owner-controlled or a verified public profile.
- **R-6** Imports point downward only; L3 never imports L1.
- **R-7** One concern per file where the file count earns its keep (relaxed:
  `ui.tsx` and `styles.css` stay whole — decided against splitting).
- **R-8** Section IDs stay in sync with nav anchors (tested).
- **R-9** Canvas colours come from `palette.ts`; token parity is tested.
- **R-10** A refactor changes no behaviour and no strings other than imports.
- **R-11** No new runtime dependency without written justification against
  the remaining JS budget (~14 KB gzip).
- **R-12** No third-party render-blocking request — fonts are now
  self-hosted, so this is fully met.
- **R-13** No consent-banner analytics.
- **R-14** Never commit a PDF, video, font binary, or file > 1 MB without a
  recorded decision; `.gitignore` lists `*.pdf`. (Self-hosted woff2 fonts
  are the one recorded decision: 20 files, 281 KB total, OFL-licensed.)
- **R-15** No secrets — none exist, no mechanism needs one.
- **R-16** Commit messages state why, not what.
- **R-17** Documentation beyond the explicit set requires a decision.
- **R-18** `npm run check` must pass before opening a PR.
- **R-19** Every bug fix ships with a test that fails without the fix.
- **R-20** A change to the mobile-menu open/close CSS re-runs the trap check.
- **R-21** A change to monogram, palette, or headline regenerates the art.

## 9. Pending tasks

- [x] Everything in the former v2 proposal — implemented (see §5).
- [ ] **Real project content** in `projects.entries` with factual links
      only — needs the owner's real descriptions and repositories (R-3:
      cannot be invented).
- [ ] Regenerate `public/og-image.png` and favicons if the monogram, palette,
      or headline ever changes (R-21).
- [ ] Optional, only if wanted: Playwright browser e2e; real-device
      a11y/perf measurement; coverage floor (`lines = 70`) once the suite
      is stable; splitting `styles.css` / `ui.tsx` / `data.ts` by ownership
      if churn justifies it.
- [ ] First deploy verification: after pushing, confirm the Pages deploy
      workflow's smoke check passes and the live site serves the new bundle.

## 10. Owner's field

> **(This is the single intentionally-empty field in this repo. Use it for
> your own notes, decisions, and reminders. Anything else left blank or
> stale in this document should be removed, not left to rot.)**

- ⬜ _(empty — reserved for the owner)_
