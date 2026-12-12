# ARCHITECTURE.md — sarish-portfolio (combined)

This is the repo's **single** architecture and status document. It combines the former editing guide and the
former `V2-ARCHITECTURE.md` into one place: what the app is, the aim, the idea, the tech stack, what is
done, warnings, and pending work. When this document and the source code
disagree, the source wins and this document has a bug.

---

## 1. What this is

A single-page, static personal portfolio site (React + Vite + TypeScript)
deployed to GitHub Pages. One page, no router, no backend, no CMS, no database,
no API, no auth. Content changes only when the owner edits a file and pushes.
Traffic is ~3,000 visits/month (~0.05 req/s) — that number is the entire
justification for having no backend.

**30-second success condition:** a visitor can state the person's name, role,
and current employer. The hero carries name, role, employer, and location above
the fold at 390 px width.

## 2. The aim

Ship a correct, tested, fast, accessible personal site that:

- loads with a small critical path (performance budget below),
- works fully on keyboard and with `prefers-reduced-motion`,
- deploys itself on push to `main` with zero manual steps,
- and (v2 goal) can be forked by a stranger who edits exactly **one config
  file and one content folder** to get their own correctly-branded site.

Explicit non-goals: no comments section, no contact-form backend, no
consent-banner analytics, no A/B testing, no SSR, no i18n, no theme toggle
beyond `prefers-color-scheme`. Each adds a failure mode disproportionate to a
personal site.

## 3. The idea / vision

> A stranger clones this repo, edits exactly one configuration file and one
> content file, and ships a correct, tested, legally-unencumbered site under
> their own name and URL — without reading any component code.

Everything in the v2 plan (§7) serves that sentence. Anything that does not is
out of scope.

## 4. Tech stack

| Layer | Choice |
|---|---|
| UI | React 19 |
| Language | TypeScript 6 (strict) |
| Build | Vite 7 (`@vitejs/plugin-react`) |
| Tests | Vitest 5 + React Testing Library (jsdom) |
| Lint | ESLint 10 (typescript-eslint, react-hooks, react-refresh) |
| Node | ≥ 22 |
| Hosting | GitHub Pages, deployed by GitHub Actions on push to `main` |
| Runtime deps | React + ReactDOM only — nothing else |

Base path is `/` locally and `/sarish-portfolio/` under GitHub Actions
(`vite.config.ts`). There is deliberately no router, no state library, no CSS
framework, no validation library.

## 5. What is done (v1)

- React + Vite + TypeScript migration; widget- and content-driven sections.
- Reusable UI components, design tokens (`src/styles/tokens.css`), reduced
  motion support, accessible navigation with a keyboard trap in the mobile
  menu, scroll reveals, Canvas 2D effects (`PrincipleCompass`, `PointerGlow`).
- Performance safeguards; tests, linting, typechecking; GitHub Pages CI/CD
  (two workflows: `ci.yml` quality gate, `deploy.yml` Pages deploy).
- Build-time metadata: `src/metadata.ts` substitutes content into `index.html`
  (escaped, JSON-LD `Person` schema generated from `data.ts`).

### Current measurements (real `npm run build`, gzip)

| Asset | Budget | Actual |
|---|---|---|
| index.html | ≤ 4 KB | 1.48 KB |
| JavaScript | ≤ 100 KB | **86.95 KB (87% of ceiling — 13 KB headroom)** |
| CSS | ≤ 15 KB | 8.62 KB |
| Images | ≤ 40 KB | ~13.7 KB |
| Fonts | 0 KB blocking | **failing — Google Fonts adds est. 150–300 KB** |
| Total critical path | ≤ 250 KB | **failing (261–411 KB with fonts)** |

45 tracked files, ~10,400 lines. 6 test files, 22 tests, no coverage threshold.

### Verified healthy

No analytics/tracking pixels; no dead exports; no orphaned CSS (all 112
classes used); no duplicate IDs, broken ARIA, or broken anchors; one `<h1>`;
no TODO / `console.*` / `eval` / `dangerouslySetInnerHTML`; balanced listener
and rAF accounting.

## 6. How to edit content

Edit **`src/assets/data.ts`** — the single source for page copy, nav labels,
links, contact details, metadata, section entries, and accessibility wording.

- Change emphasis via `headingEmphasis`, `leadEmphasis`, or `accent`. Text is
  not interpreted as HTML.
- Replace a logo by overwriting the PNG in `src/assets/` (same filename). A new
  filename needs its own static reference:
  `new URL('./your-image.png', import.meta.url).href`.
- Contact methods live in `contact.methods`; omit `href` for click-to-copy.
- `icon`, `variant`, `logoInk`, `current`, and `intern` are
  presentation/structure options, not prose. Keep at least one principle.
- Run `npm run dev` to preview (hot reload), then `npm run check` before
  pushing. The live site updates only after GitHub Actions deploys the push.

## 7. The v2 plan (proposal — not yet implemented)

Six layers, imports point strictly downward:

- **L0** `site.config.ts` — deployment + identity (owner, repository, base);
  every value resolves env var first (`GITHUB_REPOSITORY`, `SITE_BASE`,
  `SITE_URL`), literal default second.
- **L1** `src/data/` — content, one file per concern (replaces the 237-line
  `data.ts`).
- **L2** `content.ts` — schema; gains `SECTION_IDS` and optional
  `profile.country`.
- **L3** `src/ui/`, hooks, styles — presentation. **L3 must never import L1.**
- **L4** widgets. **L5** `App.tsx` composition.

The fork contract: edit exactly `site.config.ts` + `src/data/`, run
`npm ci && npm run check`, done. If a fork must edit a third text file, this
document has a bug. Rendered art (favicons, og-image, logos) is replaced by
hand — documented, not silent.

Build pipeline gains: bundle-budget gate, link-check gate, and generation of
`sitemap.xml` / `robots.txt` / `site.webmanifest` from config + content.
GitHub Pages stays the default host; the deploy job becomes a swappable
adapter (the one real reason to switch: Pages cannot set `Cache-Control`).

No Zod / runtime validation — content is local, trusted, and statically typed.

### Migration steps (sequenced — do not combine)

0. Add `LICENSE`, `.nvmrc`, `.editorconfig`, `README.md` (without fork instructions).
1. Move the 23 MB PDF out of the tree; `*.pdf` already in `.gitignore`.
2. Create `site.config.ts`; wire `vite.config.ts` base to it.
3. Generate sitemap/robots/webmanifest at build; move `metadata.url` into config.
4. De-hardcode `index.html` noscript links via `%SITE_*%`.
5. Add `profile.country`.
6. De-literalise the test suite (tests must not assert the author's identity).
7. Add build-integration + fork-simulation tests; add fork how-to to README.
8. Split `data.ts` → `src/data/` (pure move).
9. Split `ui.tsx` → `src/ui/` (pure move).
10. Add `palette.ts` + token-parity test (kill the 7 hardcoded canvas colours).
11. Add bundle-budget + link gates to CI.
12. Self-host fonts (closes the failing font budget).
13. Add `404.html` + post-deploy smoke check.
14. Split `styles.css` by ownership (last).
15. Replace this section with the implemented reality.

Steps 8, 9, 14 are pure moves: if the diff shows a changed string, the step is
wrong and must be redone.

### Normative rules (condensed)

- **R-1** Visitor copy lives only in content files; never hardcode a name,
  role, employer, or location in a component.
- **R-2** Deployment facts (URL, owner, repo, base path) live only in
  `site.config.ts`.
- **R-3** Never invent content; an unknown fact is an omitted optional field.
- **R-4** Content edits never touch component code, and vice versa.
- **R-5** Every external URL is owner-controlled or a verified public profile.
- **R-6** Imports point downward only; L3 never imports L1.
- **R-7** One section per file in `src/data/`; one component per file in `src/ui/`.
- **R-8** Section IDs come from `SECTION_IDS`; no anchor literals in ts/tsx.
- **R-9** Canvas colours come from `palette.ts`; no colour literal in `.tsx`.
- **R-10** A refactor changes no behaviour and no strings other than imports.
- **R-11** No new runtime dependency without written justification against the
  ~13 KB remaining JS budget.
- **R-12** No third-party render-blocking script; fonts are the one documented,
  temporary exception.
- **R-13** No consent-banner analytics.
- **R-14** Never commit a PDF, video, font binary, or file > 1 MB without a
  recorded decision; `.gitignore` lists `*.pdf`.
- **R-15** No secrets — none exist, no mechanism needs one.
- **R-16** Commit messages state why, not what.
- **R-17** Documentation beyond the explicit set requires a decision.
- **R-18** `npm run check` must pass before opening a PR.
- **R-19** Every bug fix ships with a test that fails without the fix.
- **R-20** A change to the mobile-menu open/close CSS re-runs the trap check.
- **R-21** A change to monogram, palette, or headline regenerates the art.

## 8. Warnings and notes

- **`index.html` must never be cached long-term.** It is the only unhashed
  file; cached HTML requesting deleted bundles breaks the site with 404s that
  look like a server outage. Mitigation (v2 step 13): a sessionStorage-guarded
  `404.html` that reloads once — an unguarded redirect loop is worse than the
  404.
- **Subpath asset bug class:** hardcoded `/assets/x.png` works at localhost
  but breaks under `github.io/repo/`. Keep the `new URL(...)` form.
- **Deep links 404 on Pages** (no rewrite rules) — hence one page with
  in-page anchors. Any future router mandates the `404.html` redirect.
- **Focus-trap rule:** a `visibility: hidden` element silently refuses
  `focus()`. Defer the call by at least two animation frames with a timer
  fallback; cleanup must cancel both. This was the site's most recently fixed
  bug.
- **Statelessness:** any preference surviving a reload goes in `localStorage`
  or the URL — never a cookie, and never a request.
- **Over-engineering guard:** load balancers, replication, queues, rate
  limiting etc. have no referent here. Porting them is exactly the
  over-engineering the methodology warns against.
- **Never added:** Three.js, React Three Fiber, GSAP, Framer Motion,
  scroll-linked 3D scenes, payment visualisations, a CMS, SSR, a server.
- **LinkedIn returns HTTP 999** to non-browsers — that link cannot be verified
  by an automated link gate.
- **No `LICENSE` yet** = legally all-rights-reserved. The single
  highest-severity omission for the fork goal.
- **Scale thresholds (pre-decided):** a second real case-study page → add a
  router only then; non-technical forkers → JSON/YAML content with build-time
  validation; a needed backend → stop and re-evaluate from scratch.

## 9. Pending tasks

- [ ] Everything in §7 — the v2 proposal is fully unimplemented.
- [ ] Add `LICENSE` (+ `README.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`
      before any public announcement; recommended: `SECURITY.md`, `.nvmrc`,
      `.editorconfig`, issue/PR templates, `dependabot.yml`, `CHANGELOG.md`).
- [ ] Close the failing font budget: self-host or remove Google Fonts
      (migration step 12) — the largest single performance win.
- [ ] Split the bundle at the canvas boundary (dynamic `import()` behind
      `IntersectionObserver` for `PrincipleCompass` + `PointerGlow`, est.
      15–30 KB gzip saved).
- [ ] Fix couplings: hardcoded `vite.config.ts` base path, `sitemap.xml` /
      `robots.txt` URLs, webmanifest identity, noscript links, hardcoded
      country, author-literal test assertions.
- [ ] Test gaps: `Sections.tsx` numbering (the most fragile code on the site),
      `CopyCard` clipboard fallback, `TiltCard`, `Header` Escape/inert/scroll,
      `useScrollReveal`, base-path/sitemap/manifest consistency. Coverage
      floor only after these close.
- [ ] Operations: `404.html`, post-deploy smoke check (assert 200, profile
      name, current bundle hash). Error visibility is deliberately absent —
      acceptable for a personal site.
- [ ] Real projects in the `entries` array with factual links only — no
      fabricated screenshots or repositories.
- [ ] Optional: Playwright browser e2e; real-device a11y/perf measurement;
      split `styles.css` (2,732 lines) by ownership.

## 10. Owner's field

> **(This is the single intentionally-empty field in this repo. Use it for
> your own notes, decisions, and reminders. Anything else left blank or
> stale in this document should be removed, not left to rot.)**

- ⬜ _(empty — reserved for the owner)_
