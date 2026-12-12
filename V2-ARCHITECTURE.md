# V2 Architecture — A Forkable Static Portfolio

> **Status:** Proposal, not yet implemented.
> Every `file:line` reference below was verified against commit `788dc93`.
> Measurements were taken from a real `npm run build` on this machine and are
> stated in bytes, not adjectives.

---

## 0. Table of contents

1. [How to use this document](#1-how-to-use-this-document)
2. [The problem this document solves](#2-the-problem-this-document-solves)
3. [System design foundations](#3-system-design-foundations)
   - 3.1 Step 1 — Requirements and scope
   - 3.2 Step 2 — Back-of-the-envelope estimation
   - 3.3 Step 3 — High-level design
   - 3.4 Step 4 — Deep dive
   - 3.5 Step 5 — Wrap up
4. [Request lifecycle](#4-request-lifecycle)
5. [What v1 actually is](#5-what-v1-actually-is)
6. [Coupling inventory](#6-coupling-inventory)
7. [V2 architecture](#7-v2-architecture)
   - 7.1 Layer model
   - 7.2 The configuration layer
   - 7.3 The content layer
   - 7.4 The schema layer
   - 7.5 The presentation layer
   - 7.6 The build pipeline
   - 7.7 The deployment layer
8. [The fork contract](#8-the-fork-contract)
9. [Open-source artifacts](#9-open-source-artifacts)
10. [Testing strategy](#10-testing-strategy)
11. [Performance budget](#11-performance-budget)
12. [Accessibility contract](#12-accessibility-contract)
13. [Failure modes and operations](#13-failure-modes-and-operations)
14. [Migration plan](#14-migration-plan)
15. [Rules](#15-rules)
16. [The next scale curve](#16-the-next-scale-curve)
17. [Appendix A — Chapter applicability matrix](#appendix-a--chapter-applicability-matrix)
18. [Appendix B — Decision log](#appendix-b--decision-log)

The body has 16 numbered sections plus two appendices; the TOC numbers them
17 and 18 to keep one continuous list.

---

## 1. How to use this document

This document has three audiences.

**If you are forking this repository**, read §8 (The fork contract) and §9
(Open-source artifacts) first. They tell you exactly which files to change and
which you must not touch.

**If you are maintaining this repository**, read §5 (current state) and §14
(migration plan). They tell you what is wrong today and the order to fix it.

**If you are evaluating the design**, read §3 (foundations) and §7
(architecture). They tell you why the system is shaped this way and what was
deliberately rejected.

The rules in §15 are normative. Everything else is explanatory. When a rule and
a code comment disagree, the rule wins; when this document and the source
disagree, the source wins and this document has a bug.

---

## 2. The problem this document solves

The repository's own copy invites reuse. Its `ARCHITECTURE.md` states the site
is "content-driven" and that `src/assets/data.ts` is the single editable
*content* source. That claim is **almost** true, and the gap between "almost" and "true" is the
entire subject of this document.

The gap is measurable:

- A person who forks this repo and edits only `data.ts` will build successfully
  and deploy to **the wrong URL**. `vite.config.ts:17` hardcodes
  `base: '/sarish-portfolio/'`.
- Their `sitemap.xml` and `robots.txt` will still point at
  `rvsarish.github.io`.
- Their installable web app will be called "Sarish R V" in the OS share sheet,
  because `public/site.webmanifest:2-4` duplicates the author's identity.
- Their first `npm test` will **fail**, because the test suite asserts the
  author's literal strings (`src/assets/data.test.tsx:17,36,55,68`).
- Legally, they may not be allowed to reuse it at all: there is no `LICENSE`.

So the design goal for v2 is not "more features". It is:

> **A stranger clones this repo, edits exactly one configuration file and one
> content file, and ships a correct, tested, legally-unencumbered site under
> their own name and URL — without reading any component code.**

Everything in §7 exists to serve that sentence. Anything that does not serve it
is out of scope.

---

## 3. System design foundations

This section applies the methodology from *System Design Interview: An Insider's
Guide* (Alex Xu) to this project. The book is written for distributed backend
systems; most of its fifteen chapters have no referent here. That is a finding,
not a hole in the analysis. §3.5 states plainly which parts do not apply and
why, so that future contributors do not port irrelevant machinery into a static
site.

The one genuinely transferable asset is the **four-step framework** (Ch. 3),
and the one genuinely transferable body of knowledge is the **static-content
subset of Ch. 1** — DNS, CDN, cache headers, statelessness, and CI automation.

### 3.1 Step 1 — Requirements and scope

> *Ch. 3: "never jump to a solution; ask questions, and when you must assume,
> write the assumption down."*

**Who visits.** Three populations, in descending order of volume:

| Visitor | Arrives from | Time budget | Success condition |
|---|---|---|---|
| Recruiter / hiring manager | LinkedIn, a shared link | 20–40 s | Names the person's role and sees one credible project |
| Engineer peer | GitHub, a tweet | 60–180 s | Reads the story and skills, judges the taste |
| The owner | Their own bookmark | — | Confirms a deploy worked |

**What must be true in 30 seconds.** The visitor can state the person's name,
role, and current employer. This is a *content* requirement that constrains the
*design*: the hero must carry name, role, employer, and location above the fold
at 390 px width without scrolling.

**Pages.** Exactly one. There is no router, no second document, no dynamic
route. This is a deliberate constraint: a single-page static site is the only
deployment shape compatible with GitHub Pages serving with no rewrite rules
(§3.4.4 explains the deep-link problem this avoids).

**Content mutability.** Content changes when the owner edits a file and pushes.
It does not change at runtime, per-user, or per-request. Therefore: no CMS, no
database, no API, no authentication, no personalization.

**Non-functional requirements.** These are stated with numbers because a
requirement without a number cannot be tested:

| ID | Requirement | Target | Measured by |
|---|---|---|---|
| NFR-1 | First contentful paint on a mid-range phone over 4G | < 1.8 s | Lighthouse mobile, throttled |
| NFR-2 | Largest contentful paint | < 2.5 s | Lighthouse mobile |
| NFR-3 | Cumulative layout shift | < 0.05 | Lighthouse |
| NFR-4 | JavaScript shipped, compressed | ≤ 100 KB | `gzip -9` on build output |
| NFR-5 | Total transferred for first visit | ≤ 250 KB | DevTools network panel |
| NFR-6 | Works with JavaScript disabled | Degraded but legible | `<noscript>` block |
| NFR-7 | Keyboard-only operable | Full nav, trap, Escape | Manual + jsdom |
| NFR-8 | Respects `prefers-reduced-motion` | No animation | `matchMedia` gate |
| NFR-9 | Zero third-party runtime requests that block render | 0 blocking | Network panel |
| NFR-10 | Deploy is atomic and reversible | One-click rollback | Git revert |

**Assumptions, written down.** The site has no login, so no session and no
cookie. Traffic is measured in thousands of visits per month, not millions;
this is what makes a backend unnecessary and is quantified in §3.2. The owner
has a GitHub account and is willing to deploy via GitHub Pages; a fork that
wants Netlify or Cloudflare Pages uses the same build output and swaps only the
deploy job (§7.7).

**Explicit non-goals.** No comments section, no contact form backend, no
analytics that require consent banners, no A/B testing, no server-side
rendering, no internationalization in v2, no dark/light theme toggle beyond
`prefers-color-scheme`. Each of these adds a failure mode disproportionate to a
personal site.

### 3.2 Step 2 — Back-of-the-envelope estimation

> *Ch. 2: "Estimation is thought experiments plus common performance numbers to
> judge whether a design meets requirements, not precise arithmetic."*

The book's method: round aggressively, write assumptions down, label units.

**Traffic.** Assumption: 3,000 visits per month, 1.4 page views per visit
(spikes when a link circulates). Using the book's formula, QPS = visits ×
pageviews ÷ 86,400:

```
3,000 × 1.4 ÷ 86,400  ≈  0.049 requests/second average
peak ≈ 2 × average    ≈  0.1 requests/second
```

A tenth of one request per second at peak, **before** accounting for the fact
that a CDN serves the response and no compute happens per request. The
conclusion is not "we need a small server". The conclusion is that any server
at all would be idle 99.99 % of its life, and GitHub Pages already absorbs this
at the edge for free. **This number is the entire justification for having no
backend.**

**Payload.** Measured from `npm run build` at `788dc93`:

| Artifact | Raw | gzip -9 |
|---|---:|---:|
| `index.html` | 4,514 B | 1,495 B |
| `index-DAjQ5keX.js` | 267,769 B | 86,785 B |
| `index-CLhZoZyR.css` | 36,293 B | 8,582 B |
| `shocals-CUg7bj0p.png` | 4,490 B | — |
| `tecnonauts-l_RySBrJ.png` | 9,253 B | — |
| **Critical path total** | **~322 KB** | **~111 KB** |

Plus the three remaining logos — `juspay.png` (1,307 B), `pwc.png` (1,005 B),
`ticket-buddy.png` (1,869 B), ~4.2 KB total — and `og-image.png` (64 KB, which
*not* loaded by the page — only by social crawlers, so it does not count
against first visit).

Reading this honestly: **the JavaScript alone is 86.8 KB compressed, which is
87 % of NFR-4's 100 KB ceiling (and 78 % of the ~111 KB compressed critical
path).** The
CSS is 8.6 KB and the HTML is 1.5 KB. This is normal for React and is the
single hardest number in the project. It means:

- There is almost no headroom left in NFR-4. Any new dependency must be
  scrutinised against a nearly-exhausted budget.
- The book's rule *"compress before sending over the internet"* is already
  satisfied by the host; the lever that remains is **shipping less code**, not
  compressing it better.

**Fonts.** `index.html` requests three families from Google Fonts:

```
DM Mono          wght 300;400;500      → 3 weights
Instrument Serif ital 0;1              → 2 styles
Manrope          wght 400;500;600;700;800 → 5 weights
```

Ten font files, each typically 15–30 KB in WOFF2, for an estimated
**150–300 KB of additional transfer on first paint** — larger than the JS
bundle, and entirely outside our build output, so it never appears in the
`dist/` measurements above. This is the largest unmeasured cost on the site and
the most obvious NFR-5 risk. (The exact byte count cannot be stated here
because the font CSS is served dynamically by Google and depends on the
visitor's User-Agent; that is itself part of the problem — see §11.)

**Storage.** Per Ch. 2: item size × count × retention. The repo is 45 tracked
files. Build artifacts are content-hashed and regenerated per deploy, so they
are not retained in git. The genuine storage question is the git history, and
there is a live 23 MB PDF sitting untracked in the working tree (§6.3).

**Availability.** Per Ch. 2, availability is the product of dependencies. The
site's uptime ceiling is:

```
P(site up) = P(GitHub Pages) × P(Google Fonts) × P(DNS)
```

Only the middle term is voluntarily accepted and removable. Removing the
render-blocking font stylesheet raises the floor and improves NFR-1
simultaneously — the rare change that improves two requirements at once.

### 3.3 Step 3 — High-level design

> *Ch. 3: "propose a high-level design and get buy-in; draw box diagrams."*

```
                          ┌──────────────────┐
                          │      Visitor     │
                          └────────┬─────────┘
                                   │ HTTPS
                          ┌────────▼─────────┐
                          │       DNS        │
                          │  (registrar or   │
                          │  GitHub Pages)   │
                          └────────┬─────────┘
                                   │ resolves to
                          ┌────────▼─────────┐
                          │   Edge CDN       │  ← GitHub Pages' CDN.
                          │  (many regions)  │    We do not operate it
                          └────────┬─────────┘    and cannot configure it.
                                   │ cache miss
                          ┌────────▼─────────┐
                          │  Origin storage  │  ← The deployed `dist/`.
                          │  (static files)  │    No compute. No database.
                          └────────┬─────────┘
                                   │ HTML + hashed JS/CSS
                          ┌────────▼─────────┐
                          │  Browser         │
                          │  ├─ parse HTML   │
                          │  ├─ fetch bundle │
                          │  ├─ React mounts │
                          │  └─ Canvas 2D    │
                          └──────────────────┘
```

**What is novel here is what is absent.** There is no application server, no
load balancer, no database, no cache tier we own, no message queue, and no
session store. Each absence is a component that cannot fail, cannot be
misconfigured, and needs no on-call rotation.

**The tiers that exist:**

| Tier | Owner | Configurable by us? |
|---|---|---|
| DNS | Registrar / GitHub | Yes (CNAME, A records) |
| CDN | GitHub Pages | **No** — only cache headers via file naming |
| Origin | GitHub Pages | Indirectly, via what we commit |
| Client | The visitor's browser | No |

This asymmetry is the most important architectural fact on the site: **the only
tier we control is the client and the build.** Every design decision should
optimise those two, because the others are not ours.

**The build pipeline as a tier.** Treating CI as a tier (Ch. 1's
"logging, metrics, automation") is what makes the origin trustworthy. A
`dist/` that was produced by a gate that type-checked, linted, tested, and
built is a different artifact from one produced by `scp`. The pipeline is the
quality boundary.

### 3.4 Step 4 — Deep dive

> *Ch. 3: "deep dive on the prioritized, most critical components first."*

Three components carry essentially all the risk. The rest is presentation.

#### 3.4.1 Cache and invalidation

The book's Ch. 1 CDN section describes the problem: content stays cached until
its TTL expires, so updating it requires either a provider invalidation API or
**versioning the URL**. Vite already solves this by content-hashing filenames:
a new build produces `index-DAjQ5keX.js` → `index-CJd9x2Pq.js`. Old and new can
coexist, and no invalidation call is needed.

That has one hard consequence:

> **`index.html` must never be cached long-term.** It is the only file whose
> name does not change, and it is the pointer to the hashed bundles. If a
> browser caches the HTML, it will request deleted bundles and the site breaks
> with 404s that look like a server outage.

GitHub Pages does not let us set `Cache-Control` headers directly. This is a
real, unfixable-on-Pages limitation and must be stated rather than hidden. The
mitigations are: (a) a `404.html` that reloads once to bust a stale cache
(§13.4), or (b) move to a host with header control (§7.7). For v2 the
recommendation is (b) for anyone who cares about this, and (a) as the default
because it costs nothing.

#### 3.4.2 Statelessness

Ch. 1 argues the web tier must be stateless so any server can serve any
request; stateful servers need sticky sessions, which makes scaling and failure
handling hard. The React SPA satisfies this *by construction*: it has no
server, so there is nowhere for state to live except the browser. The rule that
follows for v2:

> Any user preference that must survive a reload goes in `localStorage` or the
> URL. It never goes in a cookie, and it never requires a request.

Today the site has no such preference, so this is a constraint on future work
rather than a fix.

#### 3.4.3 The asset pipeline

Vite handles asset URLs through `new URL('./x.png', import.meta.url).href`,
which is why `data.ts` can reference images without knowing the deploy subpath.
This is correct and must be preserved. The failure mode it prevents is
concrete: a hardcoded `/assets/x.png` breaks under
`https://user.github.io/repo/` but works at `localhost:5173`, so the bug only
appears in production. Any v2 refactor that moves images must keep the
`new URL(...)` form or the build must gain a test that asserts the deployed
base path appears in the built CSS/JS.

#### 3.4.4 The single-page constraint

GitHub Pages serves static files with no rewrite rules. A deep link to
`/work` would request a file named `work`, which does not exist, and return
404. This is why v2 keeps **one document and hash-free in-page anchors** rather
than adding a router. The book's Ch. 3 advice — "walk concrete use cases to
surface edge cases" — is what surfaces this: *"a recruiter pastes
`site/#work` into Slack"* works; *"a recruiter pastes `site/work`"* returns 404
unless a `404.html` redirect exists.

If a router is ever added, the `404.html` redirect trick is mandatory, and it
must be tested by loading a deep URL directly, not by clicking a link.

### 3.5 Step 5 — Wrap up

> *Ch. 3: "name bottlenecks, recap, discuss error cases, operational issues,
> and the next scale curve."*

**Bottlenecks, ranked.** (1) The 86.8 KB JS bundle is 87 % of budget, leaving
13.2 KB — enough for a hotfix, not for a dependency. (2) 150–300 KB of render-blocking third-party fonts, measured by
nobody. (3) The inability to set cache headers on GitHub Pages. (4) The absence
of any runtime error visibility: if the site breaks for one visitor, we never
learn.

**What does not apply, stated once so nobody re-litigates it.** Load balancers,
database replication, sharding, message queues, cache eviction policy, unique
ID generation, consistent hashing, rate limiting, web crawlers, news feeds,
chat, autocomplete, video, and file storage have **no referent** in a static
single-page site. There is no write path, no mutable shared state, no
concurrency, and no per-request compute. Porting any of them would be exactly
the over-engineering the book warns against in Ch. 3. Appendix A records this
per chapter.

**The next scale curve.** Three defined thresholds, each with a prescribed
response, in §16.

---

## 4. Request lifecycle

A concrete trace, because the book's methodology insists on walking real use
cases rather than describing boxes.

**Cold visit** (`https://rvsarish.github.io/sarish-portfolio/`, empty cache):

1. DNS resolves `rvsarish.github.io` → an IP (TTL-bound, cached by the OS).
2. TLS handshake.
3. `GET /sarish-portfolio/` → edge returns `index.html` (4.5 KB).
4. The HTML parser reads `<head>` and blocks on the Google Fonts stylesheet.
   **This is the first and largest cost**, and it is a third-party round trip.
5. The parser reaches `<script type="module" src="/src/main.tsx">`, which in the
   built output is the hashed bundle. Module scripts are deferred, so parsing
   continues.
6. `main.tsx` checks for `#root` and throws if absent (`src/main.tsx:8`) — a
   deliberate fail-fast.
7. React mounts `App`, which renders `Header`, `Hero`, and six sections.
8. `useScrollReveal` observes elements; `PointerGlow` checks
   `matchMedia('(pointer: fine)')` and returns early on touch.
9. `PrincipleCompass` starts its `requestAnimationFrame` loop, then parks it via
   `IntersectionObserver` when off-screen.

**Warm visit** (hashed assets cached): steps 3–5 collapse; only `index.html`
revalidates. This is the CDN cache working as Ch. 1 describes.

**No-JavaScript visit**: steps 6–9 never run (the module script does not
execute; the fonts stylesheet at step 4 is plain HTML and still loads); the
`<noscript>` block in
`index.html:76-89` renders a fallback card with a link to GitHub and LinkedIn.
Note this fallback currently hardcodes the author's URLs (§6.1, items 7–8).

**The critical observation:** the request path has no dynamic branch at all.
Every visitor receives identical bytes. That is what makes the system cheap,
cacheable, and impossible to breach — there is no input, so there is no
injection surface.

---

## 5. What v1 actually is

Measured, not estimated. 45 tracked files, 10,401 lines total.

| File | Lines | Responsibility |
|---|---:|---|
| `src/styles/styles.css` | 2,732 | All global CSS |
| `src/shared/PrincipleCompass.tsx` | 440 | Canvas 2D simulation + drawing + a11y |
| `src/shared/ui.tsx` | 342 | 5 components + icon set + header logic |
| `src/shared/PointerGlow.tsx` | 299 | Cursor canvas |
| `src/widgets/Sections.tsx` | 260 | 6 page sections |
| `src/assets/data.ts` | 237 | **All editable content** |
| `src/widgets/Hero.tsx` | 140 | Hero + drag contract |
| `src/content.ts` | 128 | TypeScript schema |
| `src/metadata.ts` | 80 | Head metadata + JSON-LD |
| `src/shared/hooks.ts` | 62 | 2 hooks |
| `src/App.tsx` | 36 | Composition |
| `vite.config.ts` | 35 | Build config |
| `index.html` | 89 | Shell + tokens + noscript |

**Architectural shape:** `index.html` → `main.tsx` → `App.tsx`, with
`data.ts` as the content spine, `content.ts` as its type contract, and
`metadata.ts` injected into the HTML at build time by a Vite plugin.

**What v1 gets right and v2 must not break:**

- **One content file.** `data.ts` genuinely holds the copy, links, contact
  methods, metadata, and bundled image references. The schema in `content.ts`
  makes a malformed edit a type error rather than a blank section.
- **Generated structured data.** `metadata.ts:29-53` builds the `Person`
  JSON-LD from content, so it cannot drift from the visible copy. It escapes
  `<`, `>`, `&` and `'` for both HTML and JSON contexts (`metadata.ts:3-9`,
  `:22-27`) — this is careful work and is the reason a content edit cannot
  break out of a `<script>` tag.
- **Unresolved-token guard.** `metadata.ts:76-77` throws if any `%SITE_*%`
  placeholder survives. A missing field fails the build instead of shipping
  `%SITE_TITLE%` to production.
- **Fail-fast root.** `main.tsx:8` throws a named error rather than rendering
  nothing.
- **Media gates.** `PointerGlow.tsx:57-59` returns early for coarse pointers
  and reduced motion; the canvas is `aria-hidden="true"`.
- **Bounded event handling.** Listener add/remove counts are symmetric across
  `PointerGlow`, `PrincipleCompass`, `ui.tsx`, and `hooks.ts`; no leaks were
  found.

**What v1 gets wrong:** §6, in full.

---

## 6. Coupling inventory

Everything that ties the build to one person or one deployment. This is the
authoritative list; if an item is fixed, delete it here.

### 6.1 Values outside the content file

| `file:line` | Value | Kind |
|---|---|---|
| `vite.config.ts:17` | `base: '/sarish-portfolio/'` | **Deployment** |
| `public/sitemap.xml:4` | `https://rvsarish.github.io/sarish-portfolio/` | **Deployment** |
| `public/robots.txt:4` | same URL | **Deployment** |
| `public/site.webmanifest:2` | `"Sarish R V — Product Solution Engineer"` | Identity |
| `public/site.webmanifest:3` | `"Sarish R V"` | Identity |
| `public/site.webmanifest:4` | `"Portfolio of Sarish R V, a Bengaluru-based…"` | Identity |
| `index.html:81` | `https://github.com/rvsarish` | Identity |
| `index.html:83` | `https://www.linkedin.com/in/sarishrv/` | Identity |
| `src/metadata.ts:46` | `addressCountry: 'IN'` | Identity |
| `package.json:2` | `"name": "sarish-portfolio"` | Naming |
| `src/metadata.ts:13` | `'og-image.png'` filename assumption | Convention |

The three marked **Deployment** are the severe ones: they produce a *broken*
fork, not merely a misbranded one. The rest produce a site that works but
carries someone else's name.

### 6.2 Test-suite coupling

The tests assert the author's literals, so a fork fails CI on its first push:

- `src/assets/data.test.tsx:17,36,55,68`
- `src/shared/ui.test.tsx:33`

`data.test.tsx:16` is named as though it tests *editable content*, but it pins
one specific person's strings. This is the definition of a brittle test: it
fails when the thing it is supposed to permit changes.

### 6.3 Working-tree hazard

A 23 MB PDF (`System Design Interview…pdf`) is untracked in the repository
root. It is **not** in `.gitignore`. A single `git add -A` would commit 23 MB of
third-party copyrighted material into permanent history and — if placed in
`public/` — publish it. See §15 R-14.

### 6.4 Structural fragility

These do not break a fork immediately but make modification hazardous:

| Location | Problem |
|---|---|
| `Sections.tsx:4-15` | Module-level destructure snapshots schema keys at import; a schema rename breaks silently |
| `Sections.tsx:116` | Literal `<span>01</span>` assumes exactly one featured project |
| `Sections.tsx:139` | `` `0${index + 2}` `` assumes numbering continuing from 01 |
| `ui.tsx` | 5 components + icon map + focus trap + inert + scroll logic in one file |
| `PrincipleCompass.tsx:26-32` | 7 hardcoded canvas colours duplicating `tokens.css` |
| `PrincipleCompass.tsx:219,304,309` | `"DM Mono"` string tied to a Google Fonts request in `index.html` |
| `tokens.css:32`, `PrincipleCompass.tsx:26`, `PointerGlow.tsx:27` | `#f2b257` declared three times |
| `App.tsx:28` and `ui.tsx:317` | Monogram markup duplicated |
| `App.tsx`, `Hero.tsx:89,134`, `ui.tsx:332-336` | Section IDs duplicated with no shared constant |
| `styles.css` | 2,732 lines, class-name contracts, no module boundary |

### 6.5 What is *not* a problem

Stated to prevent wasted effort. These were checked and are fine:

- No analytics IDs, no tracking pixels, no third-party scripts beyond fonts.
- No dead exports: `TiltCard`, `CopyCard`, `ExternalLink`, `Header`, `Icon`,
  `useScrollReveal`, `useReducedMotion` all have multiple references.
- No orphaned CSS classes: all 112 classes used in TSX exist in CSS.
- No duplicate IDs, no broken `aria-controls`/`aria-labelledby`, no broken
  anchors, one `<h1>`, no heading-level jumps, all images have `alt`.
- No `TODO`, `console.*`, `eval`, `dangerouslySetInnerHTML`, or stale
  Three.js references.
- rAF start/cancel balanced in `PointerGlow` and `PrincipleCompass`.

---

## 7. V2 architecture

### 7.1 Layer model

Six layers, with a **strict downward dependency rule**: a layer may import from
the layers below it, never from the layers above or from its own level.

```
┌──────────────────────────────────────────────────────────────┐
│ L5  COMPOSITION      App.tsx                                 │
│     Assembles sections into a document. Knows order only.    │
├──────────────────────────────────────────────────────────────┤
│ L4  WIDGETS          Sections.tsx  Hero.tsx                  │
│     Compass.tsx  PointerGlow.tsx. Renders content into       │
│     markup; the canvas widgets are L4 residents too.         │
├──────────────────────────────────────────────────────────────┤
│ L3  PRESENTATION     ui/  hooks/  styles/                    │
│     Reusable primitives. Never import content.               │
├──────────────────────────────────────────────────────────────┤
│ L2  SCHEMA           content.ts  (types + guards)            │
│     Describes content shape. Imports nothing.                │
├──────────────────────────────────────────────────────────────┤
│ L1  CONTENT          data.ts                                 │
│     Literal values only. Imports L2 for its type annotation. │
├──────────────────────────────────────────────────────────────┤
│ L0  CONFIG           site.config.ts                          │
│     Deployment + identity. Read by build tooling only.       │
└──────────────────────────────────────────────────────────────┘
```

**Why this order.** L0 and L1 are data; L2 is the shape of that data; L3 is
mechanism; L4 binds mechanism to data; L5 orders L4. The rule that makes the
whole thing work is that **L3 must not import L1**. A presentation primitive
that reads `siteContent` cannot be reused for a second site, and it turns every
content edit into a re-render of shared code. Today `ui.tsx` respects this, and
v2 must keep it.

**Why `site.config.ts` is separate from `data.ts`.** They change for different
reasons and at different frequencies. `data.ts` changes when the owner gets a
new job. `site.config.ts` changes when the *deployment* changes — a different
domain, a different host, a different repository name. Conflating them is the
root cause of every **Deployment**-class bug in §6.1: the build needs to know
the URL before it renders any content, and the URL is not content.

### 7.2 The configuration layer

**New file: `site.config.ts`**

```ts
// site.config.ts — the ONLY file a fork must edit for deployment.
//
// Resolution order for every value: explicit environment variable, then the
// literal default below. CI sets the env vars from repository context so the
// file rarely needs editing at all.

const repo = process.env.GITHUB_REPOSITORY?.split('/')[1] ?? 'sarish-portfolio';
const owner = process.env.GITHUB_REPOSITORY_OWNER ?? 'rvsarish';

export const siteConfig = {
  /** Repository name; used for the Pages subpath. */
  repository: repo,
  /** GitHub owner/org name. */
  owner,

  /**
   * Base path the site is served from. A project page lives under
   * `/<repo>/`; a user page (`owner.github.io`) lives at `/`.
   * Override with SITE_BASE for a custom domain.
   */
  base: process.env.SITE_BASE ?? `/${repo}/`,

  /** Canonical origin + base, with a guaranteed trailing slash. */
  get url() {
    const origin = process.env.SITE_URL ?? `https://${owner}.github.io`;
    return new URL(this.base, origin).href;
  },
} as const;
```

**Consumers.** Four files read it and nothing else does:

| Consumer | Reads | Replaces |
|---|---|---|
| `vite.config.ts` | `base` | the hardcoded `'/sarish-portfolio/'` |
| `src/metadata.ts` | `url` | `content.metadata.url` as the canonical source |
| build plugin | `url`, `base` | generates `sitemap.xml`, `robots.txt`, `site.webmanifest` |
| CI | derives env | sets `GITHUB_REPOSITORY` automatically |

**The `metadata.url` question.** Today `data.ts:26` holds the URL as content.
It must move: the canonical URL is a deployment fact, not a sentence a visitor
reads. `metadata.ts` should take the URL from `siteConfig` and `data.ts` should
lose the field. This is a **breaking schema change**, so §14 sequences it.

**The manifest and robots/sitemap become generated.** They are the same data in
three formats, and hand-maintaining them is how they drifted in the first
place. One Vite plugin emits all three at build time from `siteConfig` +
`data.ts`. This also fixes the identity leak: the manifest's `name` comes from
`profile.name` and `short_name` from `profile.monogram.join('')`.

**What stays hand-written.** `og-image.png` and the favicon family. They are
*rendered art*, not configuration; generating them requires a headless browser
in CI, which is disproportionate. Instead v2 documents the regeneration recipe
(§11). A fork that does nothing keeps the author's mark, and that is acceptable
only because it is documented — the unacceptable version is a fork that does
not know it inherited art.

### 7.3 The content layer

**`src/data/` replaces `src/assets/data.ts`**, splitting one 237-line file into
one file per concern. The import surface stays a single object so widgets do
not change.

```
src/data/
  index.ts       re-exports the assembled siteContent
  profile.ts     name, role, location, monogram
  links.ts       github, and any future profile links
  hero.ts        introduction, suffix, accessibility labels
  story.ts       paragraphs, emphasis
  experience.ts  roles, earlier roles, logos
  projects.ts    entries, labels, index, kicker
  skills.ts      groups
  education.ts   institution, highlights
  contact.ts     methods, labels
  headings.ts    every section heading
```

**Why split a file that works.** Because a 237-line file forces every editor to
scroll past nine sections to change one, and because merging two forks that
both edited `data.ts` produces a conflict in a file neither author understands.
A file per section means a conflict is confined to the section that actually
collided. This is the Ch. 1 principle of separating tiers so they scale
independently, applied to source files.

**Constraint:** the split must be pure movement. No copy changes, no
reformatting, no "while I'm here" fixes. A migration that also edits text
cannot be reviewed.

### 7.4 The schema layer

`content.ts` stays the type contract and gains three things:

1. **Branded section IDs.** A single exported constant replaces the duplicated
   literals in `App.tsx`, `Hero.tsx:89,134`, and `ui.tsx:332-336`:

   ```ts
   export const SECTION_IDS = {
     top: 'top', story: 'story', experience: 'experience', work: 'work',
     stack: 'stack', education: 'education', contact: 'contact',
   } as const;
   export type SectionId = (typeof SECTION_IDS)[keyof typeof SECTION_IDS];
   ```

   Navigation, anchors, and scroll targets all consume this. A rename becomes
   one edit that the compiler enforces everywhere.

2. **Optional `country`**. `metadata.ts:46` hardcodes `'IN'`. It becomes
   `profile.country` with `'IN'` as the documented default, so a fork in
   another country does not ship a wrong `PostalAddress`.

3. **Array-shape guards** where the UI assumes structure. `Sections.tsx:116`
   assumes exactly one featured project and `:139` assumes contiguous
   numbering. Either the schema enforces "exactly one `variant !== 'note'`", or
   the component derives numbers from index. v2 chooses **derive from index**,
   because it removes an invariant rather than policing it.

**What v2 does *not* add: runtime validation (Zod).** `data.ts` is local,
trusted, and statically typed. `tsc` already rejects a malformed edit. Runtime
validation protects against untrusted input, and there is none — the content
never crosses a network boundary. Adding Zod would be Ch. 3's
over-engineering, and it would add a dependency to an 87 %-full budget.

### 7.5 The presentation layer

**Split `ui.tsx` (342 lines) into `src/ui/`:**

```
src/ui/
  Icon.tsx         the SVG path map
  ExternalLink.tsx
  CopyCard.tsx
  TiltCard.tsx
  Header.tsx       the focus trap, inert, scroll logic
  index.ts         barrel
```

`Header.tsx` is the one that matters: it holds the focus-trap logic that was
the subject of the most recent bug fix, and it is currently entangled with
four unrelated components. Isolating it means the trap can be tested without
mounting an icon set.

**Consolidate colour.** Canvas code cannot read CSS custom properties, which is
why `#f2b257` appears in three places. Fix: one TypeScript module exports the
palette, and **the CSS is generated from it** or a test asserts the two agree.
Generating CSS from TS is cleaner but adds a build step; a **test that parses
`tokens.css` and compares** is cheaper and catches the drift, which is the
actual bug. v2 recommends the test.

```ts
// src/ui/palette.ts — single source for canvas colours.
export const PALETTE = {
  amber: '#f2b257', amberBright: '#f7c67c', cream: '#f2efe8',
  trace: '#5fc7db', live: '#83dca7', mutedDim: '#8d8578',
  hubBacking: 'rgba(5, 8, 9, 0.72)',
} as const;
```

**Split `styles.css` (2,732 lines)** — but *last*, and only by ownership:
`base.css`, `layout.css`, `hero.css`, `sections.css`, `effects.css`,
`utilities.css`. This is a zero-behaviour change and must be verified by
comparing built CSS byte-for-byte modulo reordering. It is the lowest-value,
highest-churn refactor in the document, which is why §14 puts it last.

**Keep the flat-file convention inside folders.** No `index.tsx` re-export
pyramids, no one-folder-per-component. Folders group by layer, files stay flat.

### 7.6 The build pipeline

The pipeline gains two new gates and one generated artifact set:

```
npm run check
  ├─ tsc --noEmit            type contract holds
  ├─ eslint .                style contract holds
  ├─ vitest run              behavioural contract holds
  ├─ npm run build           the artifact is producible
  └─ NEW: bundle budget      compressed JS ≤ 100 KB, CSS ≤ 15 KB
  └─ NEW: link check         every href resolves or is documented external
```

**The bundle budget gate** is what prevents NFR-4 from silently decaying. It
reads the actual gzip size of `dist/assets/*.js` and fails with the overage:

```
✗ JavaScript budget exceeded: 86.8 KB / 100 KB used by index-DAjQ5keX.js
  plus 18.2 KB in 1 new chunk. Remove a dependency or raise NFR-4 in
  V2-ARCHITECTURE.md with a written justification.
```

**The link check gate** catches the failure mode that no type system can:
`data.ts` pointing at a repository that was renamed or deleted. It must skip
external URLs that legitimately refuse bots (LinkedIn returns HTTP 999 to
non-browsers, which is why the current LinkedIn URL cannot be verified
externally) and allow an explicit allowlist with a reason.

**Generated artifacts** (via one Vite plugin, from `siteConfig` + `data.ts`):

- `sitemap.xml` — single `<loc>` from `siteConfig.url`
- `robots.txt` — `Sitemap:` line from `siteConfig.url`
- `site.webmanifest` — `name`, `short_name`, `description`, icons
- `index.html` head — already generated by `metadata.ts`

### 7.7 The deployment layer

GitHub Pages stays the default because it is free, requires no secret, and is
the lowest-friction path for a personal site. But the deploy job becomes a
**swappable adapter** in v2, because a fork may already have Netlify or
Cloudflare Pages.

```
Build (unchanged)  →  dist/  →  ┌─ Pages      (default)
                                ├─ Netlify    (header control, redirects)
                                ├─ Cloudflare (header control, edge cache)
                                └─ any static host
```

**Why anyone would switch.** Only one reason, and it is real: **GitHub Pages
cannot set `Cache-Control` headers.** That is the §3.4.1 limitation. A host
with header control lets `index.html` be `no-cache` and hashed assets be
`immutable, max-age=31536000`, which is the textbook Ch. 1 CDN configuration.
On Pages we approximate it with `404.html` and hope.

**Deploy invariants, regardless of host:**

1. The deploy artifact is exactly what `npm run build` produced after a green
   `npm run check`. No hand-editing, no `scp` of a local `dist/`.
2. A deploy is atomic: old or new, never half.
3. A deploy is reversible by reverting the commit that triggered it.
4. The base path in the artifact matches the URL it is served from — this is
   the single most common fork failure, and it is why `siteConfig` exists.

---

## 8. The fork contract

This is the operational heart of the document. It states exactly what a
stranger does.

### 8.1 The two-file promise

A fork that wants a working site under its own name edits **exactly two text
files**:

| File | Change | Effect |
|---|---|---|
| `site.config.ts` | `owner`, `repository`, `base` | Correct URLs, sitemap, manifest, base path |
| `src/data/` | All copy, links, images | The entire visible site |

Everything else — components, styles, schema, build, tests, CI — must work
unmodified. **If a fork must edit a third text file, this document has a
bug.** That is the testable acceptance criterion for v2.

Three honest caveats, none of which violate the contract as stated:

1. **`package.json` `"name"`** remains the upstream project's name. It is
   build metadata, not visitor-visible content; a fork inherits it like the
   project's git history. Renaming is optional cosmetic cleanup, not a
   requirement.
2. **Rendered art** (§8.2) is binary and cannot be edited as text. A fork that
   skips art replacement keeps the author's mark in favicons and the social
   card — documented, not silent.
3. **A custom domain** needs `SITE_URL` in CI — an environment variable, not
   an edited file (§8.3).

The contract is about *text*: every visitor-visible string and every
URL-bearing artifact must be reachable from those two files, or derivable
from them at build time.

### 8.2 What a fork must replace but cannot generate

Rendered art. These are binaries and must be replaced by hand:

| Artifact | Size | Purpose | Regeneration |
|---|---:|---|---|
| `public/favicon.svg` | 346 B | Source mark | Hand-edit SVG |
| `public/favicon-32.png` | 1,061 B | Browser tab | Render from SVG at 32×32 |
| `public/apple-touch-icon.png` | 10,047 B | iOS home screen | Render at 180×180 |
| `public/icon-192.png` | 10,968 B | PWA | Render at 192×192 |
| `public/icon-512.png` | 35,199 B | PWA | Render at 512×512 |
| `public/og-image.png` | 64,125 B | Social card | Render at 1200×630 |

These are documented rather than generated because generating them needs a
headless browser in CI, which is a large dependency for six files that change
once. §11 gives the recipe.

Also replaced by hand: the content logos in `src/assets/*.png` (employer
marks, ~4.2 KB total). They are referenced from `src/data/` and live in
`src/assets/`, which stays put across the v2 split — swap the binaries, update
the references in `src/data/`.

### 8.3 What a fork should *not* touch

Components, styles, schema internals, build configuration, CI workflows, and
existing tests. A fork that needs to change these is either forking for a
different purpose (fine — but then it is a new project, not a fork) or has
found a genuine defect (report it, per §9).

### 8.4 The verification ritual

After editing the two files, a fork runs one command and must see green:

```bash
npm ci && npm run check
```

If any test fails, the test is wrong, not the fork. This is why §6.2's literal
assertions must be removed: a test suite that fails when you use the product
correctly is a defect in the test suite.

---

## 9. Open-source artifacts

Without a `LICENSE`, the repository is legally **all-rights-reserved** despite
copy that invites reuse. This is the single highest-severity omission, because
it invalidates the premise of this entire document.

### 9.1 Required before public announcement

| Artifact | Purpose | Content requirement |
|---|---|---|
| `LICENSE` | Legal permission to reuse | MIT recommended (short, permissive, standard); must also add `"license": "MIT"` to `package.json` |
| `README.md` | The front door | What it is, screenshot, quick start, link to this document |
| `CONTRIBUTING.md` | How to propose changes | Branch naming, commit format, the `npm run check` gate, PR expectations |
| `CODE_OF_CONDUCT.md` | Behaviour standard | Contributor Covenant 2.1 verbatim, with a contact address |

### 9.2 Recommended

| Artifact | Purpose |
|---|---|
| `SECURITY.md` | How to report a vulnerability privately; scope (this site has no backend, so scope is narrow: dependency and supply-chain risk) |
| `.nvmrc` | Pins Node to `22`, matching `package.json:6-7` and CI |
| `.editorconfig` | Prevents whitespace churn across editors |
| `.github/ISSUE_TEMPLATE/bug.md` | Structured bug reports |
| `.github/ISSUE_TEMPLATE/feature.md` | Structured proposals |
| `.github/PULL_REQUEST_TEMPLATE.md` | A checklist mirroring §15 |
| `.github/dependabot.yml` | Weekly dependency PRs, grouped |
| `CHANGELOG.md` | Keep-a-Changelog format; starts at v2 |

### 9.3 The README contract

`README.md` must answer, in this order, within one screen:

1. **What this is** — one sentence and one screenshot.
2. **How to use it** — `git clone`, `npm ci`, `npm run dev`, edit two files,
   `npm run check`, push.
3. **Where to change things** — a table pointing at `site.config.ts` and
   `src/data/`.
4. **Where the architecture is** — a link to this document.
5. **Licence** — one line plus a link to `LICENSE`.

Anything else is optional. The README is not the architecture document; it is
the 30-second pitch.

### 9.4 The `ARCHITECTURE.md` question

`ARCHITECTURE.md` previously stated the repository carries no other Markdown
documentation. Adding `V2-ARCHITECTURE.md` and `README.md` **contradicted** that
statement, and a contradictory document is worse than a stale one. (The line
has since been rewritten to defer to R-17.)

Resolution: v2 replaces `ARCHITECTURE.md` entirely. Its content splits three
ways:

- The *editing guide* moves to `README.md` (audience: fork owners).
- The *design rationale* moves to this document (audience: maintainers).
- The *changelog-style history* is deleted; git history holds it.

The "no other Markdown" rule existed to prevent documentation sprawl. It is
superseded by the explicit document set: `README.md`, `CONTRIBUTING.md`,
`CODE_OF_CONDUCT.md`, `SECURITY.md`, `CHANGELOG.md`, this file, and the
GitHub template Markdown under `.github/` (issue templates, PR template).
The rule becomes "no Markdown beyond this set", which is
enforceable and non-contradictory.

---

## 10. Testing strategy

Today: 6 test files, 393 lines, 22 tests, no coverage threshold.

**Covered:** metadata escaping and JSON-LD; Story/Education/Contact render;
Hero smoke and reduced-motion copy; compass label and loop parking; PointerGlow
media gating; Icon/ExternalLink/Header focus deferral.

**Uncovered, and it matters:**

| Untested | Risk |
|---|---|
| `Sections.tsx` Experience/FeaturedProject/Stack | The numbering logic at `:116,:139` is the most fragile code on the site |
| `CopyCard` clipboard + `execCommand` fallback | Silent failure on the contact section |
| `TiltCard` pointer math | Visual-only; low risk |
| `Header` Escape/inert/scroll | The focus trap — **the site's most recently fixed bug** |
| `useScrollReveal` | Content may never become visible if it fails |
| Base path / sitemap / manifest consistency | **The exact fork-time failure mode** |

### 10.1 The test pyramid for this project

```
        ┌─────────────────────┐
        │  Integration (few)  │  Build the site, grep dist/ for
        │                     │  correct base path, sitemap URL,
        └─────────────────────┘  manifest name. Catches fork breakage.
        ┌─────────────────────┐
        │  Component (many)   │  Render a section with fixture data,
        │                     │  assert semantics + a11y.
        └─────────────────────┘
        ┌─────────────────────┐
        │  Unit (some)        │  Pure functions: escaping, numbering.
        └─────────────────────┘
```

### 10.2 Rules

Testing rules are numbered **T-1…T-6**, a separate namespace from the
architectural rules R-1…R-21 in §15.

**T-1. Tests must not assert the author's identity.** Replace literals with
values imported from `data.ts`. A test may assert *shape* and *invariants*
("the first paragraph is non-empty", "every logo URL is absolute"), never a
specific sentence.

**T-2. Every bug fix gets a test that fails without the fix.** The mobile-menu
focus bug is the model: the test pins the *two-frame deferral*, and was
verified to fail against the previous one-frame code. A test that passes
against the broken code is worse than no test, because it creates false
confidence. My first attempt at that test was exactly this failure and was
rewritten.

**T-3. Assert the contract, not the implementation.** "Focus ends up inside the
nav" is a contract. "`requestAnimationFrame` is called twice" is an
implementation detail — acceptable only when the contract cannot be expressed
in jsdom, and then the limitation must be named in a comment.

**T-4. Add the build-integration test.** One test that runs the Vite build with
`GITHUB_ACTIONS=true` and asserts:

```
dist/index.html       contains href="/<repo>/assets/"
dist/sitemap.xml      contains siteConfig.url
dist/site.webmanifest name === data profile.name
dist/index.html       contains no "%SITE_" substrings
```

This single test would have caught every Deployment-class bug in §6.1.

**T-5. Coverage floor.** Set `coverage.thresholds.lines = 70` once the
uncovered list above is closed. Do not set it before, because a red baseline
teaches contributors to ignore the gate.

**T-6. Add the fork-simulation test.** Build with
`GITHUB_REPOSITORY=stranger/their-repo` and assert the resulting `dist/`
contains no `sarish` or `rvsarish` substring. This is the cheapest possible
enforcement of the §8.1 fork contract: T-4's integration test builds with the
real repository context, which means identity leaks survive it by
definition — the fork simulation is the only test that catches them.

---

## 11. Performance budget

Derived from §3.2's real measurements. The budget is a **test**, not an
aspiration.

| Resource | Current | Budget | Headroom |
|---|---:|---:|---:|
| JS (gzip) | 86.8 KB | 100 KB | **13.2 KB** |
| CSS (gzip) | 8.6 KB | 15 KB | 6.4 KB |
| HTML (gzip) | 1.5 KB | 4 KB | 2.5 KB |
| Images, first visit | 13.7 KB | 40 KB | 26.3 KB |
| Fonts | ~150–300 KB (est.) | **0 KB blocking** | — |
| **Total critical path** | **~111 KB + fonts** | **250 KB** | — |

**NFR-5 is currently failing**: ~111 KB critical path + 150–300 KB of fonts =
261–411 KB against a 250 KB ceiling. The fonts alone put it over; migration
step 12 exists to close this. State failures as failures.

### 11.1 The three actions, in value order

**1. Self-host the fonts, or remove them.** This is the largest single win and
the hardest to argue against. Options, in descending preference:

- **Self-host WOFF2 with `font-display: swap` and a preload** for the one
  weight actually used above the fold. Removes a third-party round trip,
  removes a Google dependency from the availability product, and lets us set
  `Cache-Control: immutable` — except on Pages, where we cannot, which is
  very nearly a reason to switch hosts.
- **Subset to Latin basic** — typically 60–80 % smaller.
- **Drop a family.** Three families (DM Mono, Instrument Serif, Manrope) across
  ten weight files is a lot of typographic range for one page.

Do not solve this by adding a fourth mechanism (a font CDN, a loader library).
Fix it by shipping fewer bytes.

**2. Split the bundle at the canvas boundary.** `PrincipleCompass` (440 lines)
and `PointerGlow` (299 lines) are ~740 lines of code that do nothing until the
user scrolls to the compass and moves a fine pointer. A dynamic `import()`
behind `IntersectionObserver` moves both out of the critical path. Estimated
saving: 15–30 KB gzip. This is the only remaining lever with meaningful
headroom.

**3. Keep the budget gate green.** §7.6. A budget without a failing test is a
paragraph.

### 11.2 Regenerating the rendered art

Required whenever the monogram or palette changes:

```
favicon.svg      hand-authored source
favicon-32.png   32×32    from SVG
apple-touch-icon 180×180  from SVG
icon-192.png     192×192  from SVG
icon-512.png     512×512  from SVG
og-image.png     1200×630 name + role + monogram on the site palette
```

Use any browser at exact pixel size, or `rsvg-convert -w N -h N`. The OG image
is not derived from the SVG — it is a composed card and must be laid out as
one. `ARCHITECTURE.md:37` already notes it must be regenerated when the
headline changes; v2 makes that a checklist item in the PR template.

---

## 12. Accessibility contract

Non-negotiable, and the reason the focus-trap bug mattered.

| Requirement | Implementation | Test |
|---|---|---|
| One `<h1>` | `Hero` | `audit` asserts count === 1 |
| No heading-level jumps | Section order | assert `h1→h2→h3` only |
| Every image has `alt` | `data.ts` `alt` fields | assert non-empty |
| Decorative canvas is hidden | `aria-hidden="true"` on both canvases | assert attribute |
| Keyboard trap in mobile menu | `Header.tsx` | Tab cycle, Shift+Tab, Escape |
| Focus visible | `:focus-visible` styles | manual + computed-style |
| `prefers-reduced-motion` | gates in both canvas components | assert `matchMedia` respected |
| Touch targets ≥ 44×44 px | CSS | measure bounding boxes |
| Colour contrast ≥ 4.5:1 | token pairs | compute ratio |
| Skip link | `App.tsx` | assert first focusable |
| `inert` on background while menu open | `Header.tsx` | assert `main.inert` |

**The focus-trap rule, stated precisely**, because it is the bug that already
happened once: the nav transitions from `visibility: hidden` to `visible`, and
a hidden element silently refuses `focus()`. The focus call must be deferred by
**at least two animation frames**, with a timer fallback for throttled rAF, and
the cleanup must cancel both. Any future change to the nav's open/close CSS
must re-run the manual trap check.

---

## 13. Failure modes and operations

> *Ch. 3: "discuss error cases, operational issues."*

No monitoring exists today. That is acceptable for a personal site and
unacceptable for a site that advertises itself as a working example. v2 adds
the minimum.

### 13.1 Failure catalogue

| Failure | Likelihood | Blast radius | Detection | Mitigation |
|---|---|---|---|---|
| Deploy succeeds, site broken | Medium | Total | None today | Deploy gate + post-deploy smoke check |
| Stale `index.html` → 404 bundles | Medium | Total | User report | `404.html` reload; or host with headers |
| GitHub Pages outage | Low | Total | None | Accept; document the SLA product |
| Google Fonts outage | Low | Degraded | None | Self-host |
| Base path wrong after fork | **High** | Total | Build test | `siteConfig` + integration test |
| Renamed repo → dead links | Medium | Local | Link check | Link gate |
| Dependency CVE | Low | Varies | Dependabot | Weekly PRs |
| Broken image reference | Low | Local | Build | Vite fails on missing asset |

### 13.2 The post-deploy smoke check

The cheapest meaningful monitoring: after deploy, fetch the live URL and assert
three things.

```
GET <siteConfig.url>
  ✓ 200
  ✓ body contains profile.name
  ✓ body contains the current bundle hash
```

The third assertion is the important one. It distinguishes "the CDN is up" from
"the CDN is serving the build we just made", which are different questions and
only the second one matters. A stale-cache incident looks exactly like a
successful deploy from the outside.

### 13.3 Error visibility

Optional, and it must respect §3.1's non-goal of consent-banner analytics. The
proportionate option is a `window.onerror` handler that reports to a
privacy-respecting collector, or nothing at all. **Nothing at all is a valid
answer** for a personal site; the honest version of that answer is written here
rather than left implicit.

### 13.4 The `404.html` trick

For single-page apps on static hosts without rewrite rules:

```
404.html = a page that replaces the path with / and reloads once,
           guarded by sessionStorage so it cannot loop.
```

This is the only mitigation available on GitHub Pages for the stale-HTML
problem in §3.4.1. It must be guarded; an unguarded redirect loop is a worse
bug than the 404.

### 13.5 Rollback

`git revert <deploy-commit>` and let CI redeploy. This is why deploys must be
commit-driven and atomic (§7.7). A site deployed by dragging a folder into a
web UI cannot be rolled back, only re-dragged.

---

## 14. Migration plan

Sequenced so every step leaves the site working. Each is independently
reviewable and independently revertible. **Do not combine steps.**

| # | Step | Files | Why this order |
|---|---|---|---|
| 0 | Add `LICENSE`, `.nvmrc`, `.editorconfig`; add `README.md` **without** the fork instructions | new | Zero code risk; unblocks the entire premise. The fork how-to is added at step 7, when it becomes true |
| 1 | Move 23 MB PDF out of the tree; add `*.pdf` to `.gitignore` | `.gitignore` | Prevents accidental 23 MB history |
| 2 | Create `site.config.ts`; wire `vite.config.ts` base to it | 2 | Smallest change that fixes the fork-breaking bug |
| 3 | Generate `sitemap.xml`, `robots.txt`, `site.webmanifest` at build **and** move `metadata.url` into `siteConfig` | plugin, delete 3 files, schema + data + metadata | Removes identity duplication; one revert unit because the schema change and the generated artifacts must land together (the doc's one admitted exception to "do not combine") |
| 4 | De-hardcode `index.html` noscript links via `%SITE_*%` | `index.html`, `metadata.ts` | Removes last identity leak (`metadata.ts` gains the new substitutions) |
| 5 | Add `profile.country` | schema + data | Fixes hardcoded `'IN'` |
| 6 | De-literalise the test suite | 2 test files | Makes `npm test` pass for a fork |
| 7 | Add build-integration and fork-simulation tests (§10.2 T-4, T-6); add the fork how-to to `README.md` | 2 new + README | Locks in steps 2–5; README only promises what now holds |
| 8 | Split `data.ts` → `src/data/` | 11 files incl. `index.ts`, pure move | Reviewable only if it changes nothing else |
| 9 | Split `ui.tsx` → `src/ui/` | 6 files, pure move | Isolates the focus trap |
| 10 | Add `palette.ts` + token-parity test | 2 | Kills the triple-declared amber |
| 11 | Add bundle budget + link gates to CI | CI + script | Enforces §11 |
| 12 | Self-host fonts (§11.1) | `index.html` + `public/fonts/` | Closes NFR-9; recorded decision per R-14 |
| 13 | Add `404.html` + post-deploy smoke check | 2 | §13.4's mitigation, §13.2's check |
| 14 | Split `styles.css` by ownership | 6 files | Highest churn, lowest value — **last** |
| 15 | Replace `ARCHITECTURE.md`; update this document | docs | Only after the code matches |

**Steps 8, 9, and 14 are pure moves.** If the diff shows a changed string,
the step is wrong and must be redone.

---

## 15. Rules

Normative. A PR violating a rule needs a written justification in its
description.

### Content and configuration

- **R-1.** Visitor-readable copy lives only in `src/data/`. Never hardcode a
  name, role, employer, or location in a component.
- **R-2.** Deployment facts (URL, owner, repository, base path) live only in
  `site.config.ts`. Never hardcode them in content or components.
- **R-3.** Never invent portfolio content. If a fact is unknown, make the
  field optional in the schema and leave it out rather than writing a
  plausible placeholder.
- **R-4.** Content edits never touch component code, and component edits never
  touch content.
- **R-5.** Every external URL in content must be one the owner controls or a
  verified public profile.

### Architecture

- **R-6.** Dependencies point downward only (§7.1). L3 presentation must never
  import L1 content. **Enforcement:** eslint `no-restricted-imports` per-glob
  overrides in `eslint.config.js` (flat config `files` blocks) — no new
  dependency needed. `tsc` contributes nothing here; the rule is a lint rule
  or it is nothing. Note also: `site.config.ts` must live under `src/` (or be
  added to both tsconfig `include` and the eslint globs) or it escapes both
  gates — the fork's most critical file cannot be the one file nothing
  checks.
- **R-7.** One section per file in `src/data/`. One component per file in
  `src/ui/`. No barrel pyramids beyond one `index.ts` per folder.
- **R-8.** Section IDs come from `SECTION_IDS` in `content.ts`. No string
  literals for anchors in any `.ts`/`.tsx` file. (CSS `#id` selectors cannot
  import constants; a parity test asserting every `SECTION_IDS` value has a
  matching selector in `styles.css` covers that side.)
- **R-9.** Canvas colours come from `palette.ts`. No colour literal — hex or
  `rgb()`/`rgba()`/`hsl()` — may appear in a `.tsx` file.
- **R-10.** A refactor commit changes no behaviour and no strings *other
  than import paths*. If the built output differs beyond module boundaries,
  the refactor is wrong.

### Dependencies and budget

- **R-11.** No new runtime dependency without a written justification against
  the 13.2 KB remaining JS budget.
- **R-12.** No third-party runtime script that can block render. Fonts are
  the one documented exception today — a violation of NFR-9 that migration
  step 12 exists to close. The exception is scheduled, not permanent.
- **R-13.** No analytics that requires a consent banner.

### Repository hygiene

- **R-14.** Never commit a PDF, video, font binary, or file over 1 MB without
  an explicit decision recorded in the PR. `.gitignore` must list `*.pdf`.
- **R-15.** No secrets. There are none today and there is no mechanism that
  needs one.
- **R-16.** Commit messages state *why*, not *what*. The diff already says
  what.
- **R-17.** Documentation beyond `README.md`, `CONTRIBUTING.md`,
  `CODE_OF_CONDUCT.md`, `SECURITY.md`, `CHANGELOG.md`, this file, and the
  GitHub template Markdown under `.github/` (issue/PR templates) requires a
  decision. The old "one Markdown file only" rule is superseded and must be
  replaced everywhere it is stated.

### Verification

- **R-18.** `npm run check` must pass before a PR is opened. CI runs the same
  command; a red CI is not a merge conflict, it is an unfinished PR.
- **R-19.** Every bug fix ships with a test that fails without the fix
  (§10.2 T-2).
- **R-20.** A change to the mobile menu's open/close CSS requires re-running
  the keyboard trap check (§12).
- **R-21.** A change to the monogram, palette, or headline requires
  regenerating the rendered art (§11.2).

---

## 16. The next scale curve

> *Ch. 3: "discuss the next scale curve."*

Three thresholds, each with a prescribed response. The point is to decide
**now** what will trigger a change, so the change is a decision and not a
panic.

### Threshold 1 — "I need more than one page"

**Trigger:** a second real project needs a case-study page.
**Response:** add a router **only then**, plus the `404.html` redirect (§13.4),
plus a build-integration test that deep links resolve. Do not add a router in
anticipation.

### Threshold 2 — "forking must not require editing TypeScript"

**Trigger:** non-technical people want to use this.
**Response:** add a JSON or YAML content file with runtime validation (Zod) at
build time. This is the *only* condition under which §7.4's "no runtime
validation" is revisited, and it is a genuine change in requirements, not a
refactor.

### Threshold 3 — "the design needs a real backend"

**Trigger:** a contact form that must deliver email, or per-visitor content.
**Response:** stop. A static site's value is that it has no backend. Use a
hosted form service that posts to an email address; if that is insufficient,
the project has outgrown this architecture and should be re-evaluated against
Ch. 1 from scratch — with the estimate in §3.2 redone, because the traffic
assumption that justified "no backend" would have changed.

**What will never be added**, restated because it is asked repeatedly:
Three.js, React Three Fiber, GSAP, Framer Motion, scroll-linked 3D scenes,
payment-network visualisations, a CMS, SSR, and a server. These were removed
deliberately. Reintroducing any of them is a new project, not an iteration.

---

## Appendix A — Chapter applicability matrix

Recorded so that nobody re-derives it. "Yes" means a principle transfers to
this static site; "No" means the chapter has no referent and porting it would
be over-engineering (Ch. 3).

| Ch. | Topic | Applies | Transferred principle |
|---:|---|---|---|
| 1 | Scale from zero | **Partial** | DNS, CDN, cache headers, statelessness, CI automation |
| 1 | Load balancer | No | No server pool exists |
| 1 | DB replication / sharding | No | No database, no write path |
| 1 | Message queue | No | No async work, no backend |
| 1 | Multi data center | **Delegated** | GitHub's CDN is multi-region; we configure nothing |
| 2 | Estimation | **Yes** | §3.2 performance budget and traffic sanity check |
| 2 | Latency numbers | **Yes** | Bytes-over-wire dominates; justify compression and fewer requests |
| 2 | Availability nines | **Yes** | Uptime = product of Pages × Fonts × DNS |
| 3 | Four-step framework | **Yes** | The structure of §3 |
| 3 | Avoid over-engineering | **Yes** | The governing constraint of this whole document |
| 4 | Rate limiter | No | No API, no abuse surface |
| 5 | Consistent hashing | No | No sharded state |
| 6 | Key-value store | No | No storage layer |
| 7 | Unique ID generator | No | No IDs are generated |
| 8 | URL shortener | No | No redirects |
| 9 | Web crawler | No | We are the crawled, not the crawler |
| 10 | Notification system | No | No push, no email pipeline |
| 11 | News feed | No | No per-user content |
| 12 | Chat system | No | No realtime, no sockets |
| 13 | Autocomplete | No | No query serving |
| 14 | YouTube | No | No media pipeline |
| 15 | Google Drive | No | No file storage |

**Summary: of fifteen chapters, two apply fully (2 and 3), one applies
partially (1), one is delegated to the host (1's multi-region), and eleven do
not apply.** That ratio is the honest answer to "how do I system-design a
portfolio site": the design work is in the requirements, the budget, and the
fork contract — not in distributed-systems machinery.

---

## Appendix B — Decision log

| Decision | Alternatives considered | Why rejected |
|---|---|---|
| Separate `site.config.ts` from `data.ts` | One file | They change for different reasons; conflating them caused the fork-breaking bugs |
| Generate sitemap/robots/manifest at build | Keep static, add a note | Hand-maintained triplicates already drifted |
| Test palette parity instead of generating CSS | Generate CSS from TS | A build step for 7 constants; a test catches the same drift |
| Derive project numbering from index | Enforce "exactly one featured" in schema | Removing an invariant beats policing it |
| Keep GitHub Pages default | Default to Netlify | Pages needs no secret and no account beyond the one you already have |
| No Zod | Add runtime validation | Content is local and trusted; the dependency costs budget |
| `404.html` reload | Ignore stale-HTML problem | User-visible total failure; the guard is ~10 lines |
| Keep flat files inside folders | One-folder-per-component | Convention already established; churn without benefit |
