# sarish-portfolio

A single-page, static personal portfolio — React 19, TypeScript, Vite,
deployed to GitHub Pages by GitHub Actions. No backend, no CMS, no database:
content changes when the owner edits a file and pushes.

**Live site:** <https://rvsarish.github.io/sarish-portfolio/>

## Quick start

```bash
npm ci        # Node >= 22 (see .nvmrc)
npm run dev   # local dev server on http://127.0.0.1:5173
npm run check # typecheck + lint + tests + production build — must be green
```

## Editing content

All visitor-visible copy, links, contact methods, and metadata live in
**`src/assets/data.ts`** (schema: `src/content.ts`). Edit that file only;
component code never contains content. Restart `npm run dev` if it was not
already running, then run `npm run check` before pushing.

Rendered art is replaced by hand, keeping filenames: `public/favicon.svg`,
`public/favicon-32.png`, `public/apple-touch-icon.png`, `public/icon-192.png`,
`public/icon-512.png`, `public/og-image.png`, and employer logos in
`src/assets/`.

See [`ARCHITECTURE.md`](./ARCHITECTURE.md) for the full design, rules,
warnings, and status.

## Forking this portfolio

This repo is designed to be forked into your own site by editing exactly two
places:

1. **`src/site.config.ts`** — your deployment identity: `owner`,
   `repository`, `base`, and `siteUrl`. These drive the Vite base path, the
   sitemap, robots.txt, the webmanifest, and the generated metadata.
2. **`src/assets/data.ts`** — all of your content: name, role, experience,
   projects, links, contact methods.

Then:

```bash
npm ci && npm run check   # must be green
```

Push to `main` and enable GitHub Pages (deploy via the bundled GitHub
Actions workflow, branch `main`). The build reads `GITHUB_REPOSITORY`
automatically in CI, so on GitHub Actions you normally do not even need to
touch `site.config.ts`.

**Verify after your first deploy:** open the site and check that the hero
loads, images resolve, and the browser tab shows your name. A wrong `base`
produces a blank page with 404 assets — that means `base` does not match the
URL GitHub Pages serves (e.g. repo `yourname/yourname.github.io` uses
`base: '/'`, everything else uses `base: '/repo-name/'`).

Rendered art (favicons, og-image) is binary and must be replaced by hand —
documented, not silent. A custom domain needs `SITE_URL` set in CI (an env
var, not a file edit).

If a fork must edit a third text file, the fork contract is broken — please
open an issue.

## Deployment

Push to `main`. `.github/workflows/deploy.yml` runs the full quality gate,
builds with the GitHub Pages base path, and publishes. `ci.yml` runs the same
gate on pull requests. Deploys are atomic and reversible with `git revert`.

## License

MIT — see [LICENSE](./LICENSE).
