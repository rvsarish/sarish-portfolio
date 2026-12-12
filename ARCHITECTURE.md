# Portfolio — editing and architecture

> **Planning a fork, or a v2 restructure?** Read
> [`V2-ARCHITECTURE.md`](./V2-ARCHITECTURE.md). It is the system-design document:
> requirements, measurements, the coupling inventory, the fork contract, and the
> migration plan. This file remains the short editing guide for the current code.

## How to edit content

Edit **`src/assets/data.ts`**. This is the single source for page copy, navigation labels, links, contact details, metadata, section entries, and accessibility wording. The file includes comments and uses simple quoted strings and arrays.

- Change emphasis using the `headingEmphasis`, `leadEmphasis`, or `accent` fields. Text is not interpreted as HTML.
- To replace a logo, overwrite the corresponding PNG in `src/assets/` while keeping its filename. A new filename must use its own static reference: `new URL('./your-image.png', import.meta.url).href`. Vite bundles/checks these references and handles the GitHub Pages subpath.
- Replace `public/favicon.svg` to change the favicon.
- Contact methods live in `contact.methods`. Omit `href` for a click-to-copy method; add an external URL to make a link instead. Keep the existing `icon` choice when editing prose.
- Keep at least one principle. `icon`, `variant`, `logoInk`, `current`, and `intern` are presentation/structure options, not ordinary prose.
- Type checking catches data-shape errors but not factual errors, broken external links, or overly long text. Review layout and factual content after edits.

For local development, run `npm run dev` and open the address printed by Vite. Editing data hot-reloads the page. Run `npm run check` after editing. An online static site does **not** update when its source alone is changed: push the change and wait for the GitHub Actions build and deploy to complete. No CMS, backend, or runtime editor is required.

The browser title and search/social metadata are injected into `index.html` from the same content file at Vite startup/build time. SVG geometry, CSS, canvas drawing settings, HTML structure, and internal section IDs deliberately stay in implementation code.

# Architecture — optional future work

Updated against the current codebase on 2026-12-09.

The completed recommendations from the original ChatGPT proposal are no longer listed here. The current site intentionally uses a lightweight, personal-profile design rather than the original multi-scene 3D proposal.

Completed work includes React, Vite, and TypeScript; widget- and content-driven sections; reusable UI components; design tokens; reduced-motion support; accessible navigation; scroll reveals; Canvas 2D effects; performance safeguards; tests, linting, typechecking, and GitHub Pages CI/CD.

## Optional, only if wanted

- Add a router and detail pages only if separate project pages become necessary.
- Build browser end-to-end tests with a browser runner such as Playwright. The current tests use Vitest and React Testing Library in jsdom.
- Measure accessibility and performance on real mobile devices and desktop browsers; these checks are not replacements for the automated gates.
- Add projects to the `entries` array in `src/assets/data.ts` with real descriptions, technology stacks, and links. Keep factual links only; no fabricated screenshots or repositories.
- Regenerate `public/og-image.png` if the headline or monogram changes; it is a static 1200×630 render, not built from `data.ts` at build time.
- Split the global stylesheet by actual section ownership if it becomes difficult to maintain. The current global CSS is not CSS Modules.
- Add a scoped persistent store only if a future interaction genuinely requires state shared across sections. Current interaction state is local and does not need Zustand.
- Add runtime content validation only if content originates externally or from an untrusted source. Local TypeScript data is already statically checked; Zod is unnecessary for it.

## Not part of the current direction

The old proposal recommended Three.js, React Three Fiber, Drei, GSAP, Motion, scroll-linked 3D scenes, payment-network visualizations, system architecture scenes, a technology universe, and multiple scene controllers. Those scenes, their content, and dependencies were intentionally removed.

The site now has one Canvas 2D working-principles compass and a quiet precision pointer cursor (a dot with a soft trailing halo and a hover ring). Do not reintroduce the 3D stack, payment showcase sections, or additional graphics dependencies without a new design decision. The cursor is deliberately static in shape — no rotation, spin-up, or trails — so it never competes with reading or scrolling.

Repeated circular graphics and generic loaders are also not planned. The favicon is a minimal profile icon; no further graphics motif is implied by this document.

The original image-link and diagram clutter, non-existent feature/entity/provider/page/scenes-core directories, hypothetical model paths, and unnecessary dependencies were removed rather than treated as architecture to recreate.

## Current scope

- `src/`: application entry (`main.tsx`) and composition (`App.tsx`) at the top level
- `src/widgets/`: `Hero.tsx` and `Sections.tsx` (Story, Experience, FeaturedProject, Stack, Education, Contact)
- `src/assets/data.ts`: the single editable content source, including bundled image references
- `src/content.ts`: the TypeScript schema for editable content
- `src/metadata.ts`: escaped build-time substitution of content into static head metadata, plus generated `Person` JSON-LD
- `src/shared/`: `ui.tsx` (Icon, ExternalLink, CopyCard, TiltCard, Header), `hooks.ts`, `PointerGlow.tsx` (quiet precision cursor), `PrincipleCompass.tsx` (Canvas 2D compass)
- `src/styles/`: design tokens and the global stylesheet
- `src/test-setup.ts`: Vitest jsdom setup
- `.github/workflows/`: tests, linting, typechecking, build, and GitHub Pages deployment

`public/` holds the static head assets: `favicon.svg` (the source mark), `favicon-32.png`, `apple-touch-icon.png` (180×180), `icon-192.png`/`icon-512.png`, `og-image.png` (1200×630), `site.webmanifest`, `robots.txt`, and `sitemap.xml`. The PNGs are rendered from `favicon.svg`'s geometry on the site palette; keep them consistent if the mark changes. `robots.txt` and `sitemap.xml` name the production URL directly, so they are deploy-correct and harmless in local development.

Social and structured metadata are generated rather than hand-written: `src/metadata.ts` substitutes `%SITE_*%` placeholders and replaces the `<!-- %SITE_JSON_LD% -->` slot in `index.html` with a `Person` schema built from `data.ts`. JSON-LD values are escaped for `<`, `>`, and `&` so a content edit cannot break out of the script element. Some `<link>`/`<meta>` values use Vite's `%BASE_URL%`, which resolves to `/sarish-portfolio/` under GitHub Actions and `/` locally.

The codebase intentionally uses one flat file per concern instead of one-directory-per-component folders and barrel re-export files.

The repository's Markdown set is deliberately small — this file plus
`V2-ARCHITECTURE.md` today; the full target set and its rule live in
`V2-ARCHITECTURE.md` §15 (R-17). Update this file when completing or deciding
against any of the optional items above.
