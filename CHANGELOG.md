# Changelog

All notable changes to this project are documented in this file. The format
is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added
- Fork contract, implemented and test-enforced: `src/site.config.ts`
  deployment-identity layer (env-var first, literal default second) driving
  the Vite base path, sitemap, robots, webmanifest, and generated metadata;
  content moved to `src/data/data.ts`; fork-simulation test builds as a
  stranger and asserts no upstream identity in the output.
- Bundle-budget gate and link-check gate (`scripts/`), wired into
  `npm run check` and CI; post-deploy smoke check asserting the served
  bundle hash; `public/404.html` stale-cache recovery.
- Self-hosted fonts (latin + latin-ext woff2, OFL-licensed) replacing all
  third-party Google Fonts requests; lazy-loaded canvas components
  (`PrincipleCompass`, `PointerGlow`) split out of the critical bundle.
- Canvas palette module (`src/shared/palette.ts`) with token-parity tests;
  tests for section numbering, CopyCard fallback, TiltCard, Header keyboard
  trap and scroll, useScrollReveal observer semantics.

### Changed
- Test suite de-literalised: no test asserts the author's identity.
- `ARCHITECTURE.md` consolidated into the repo's single architecture and
  status document, now describing the implemented v2.

### Removed
- `V2-ARCHITECTURE.md` (folded into `ARCHITECTURE.md`).

## [1.0.0] — 2026-12-12

### Added
- Initial personal portfolio: React 19 + TypeScript + Vite single-page site,
  content-driven sections from `src/assets/data.ts`, design tokens,
  reduced-motion support, accessible navigation with mobile-menu keyboard
  trap, scroll reveals, Canvas 2D effects (principle compass, precision
  cursor), build-time metadata and JSON-LD, tests, linting, typechecking,
  and GitHub Pages CI/CD.
