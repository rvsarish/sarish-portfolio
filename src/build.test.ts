import { fileURLToPath } from 'node:url';

// @vitest-environment node
import { build } from 'vite';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';

// T-4 build-integration and T-6 fork-simulation tests.
//
// These build the real site through Vite's Node API (same config as CI) and
// assert against the produced dist/ output. They exist because every
// Deployment-class failure mode — wrong base path, sitemap URL, manifest
// identity — is invisible to component tests and only appears in a built
// artifact.

const projectRoot = fileURLToPath(new URL('..', import.meta.url));
const distDir = path.join(projectRoot, 'dist');

async function buildSite(environment: Record<string, string> = {}) {
  const previous: Record<string, string | undefined> = {};
  for (const key of Object.keys(environment)) {
    previous[key] = process.env[key];
    process.env[key] = environment[key];
  }
  try {
    await build({ configFile: path.join(projectRoot, 'vite.config.ts') });
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

function readDist(relativePath: string) {
  return readFileSync(path.join(distDir, relativePath), 'utf8');
}

const ownerIdentity = { GITHUB_ACTIONS: 'true', GITHUB_REPOSITORY: 'rvsarish/sarish-portfolio' };

afterAll(async () => {
  // A fork-simulation build leaves dist/ pointing at the stranger's repo;
  // rebuild with real identity so subsequent tooling sees the true state.
  if (existsSync(distDir)) {
    await buildSite(ownerIdentity);
  }
});

describe('build integration (T-4)', () => {
  it('builds and emits the expected artifact set', async () => {
    await buildSite(ownerIdentity);
    expect(existsSync(path.join(distDir, 'index.html'))).toBe(true);
    expect(existsSync(path.join(distDir, 'robots.txt'))).toBe(true);
    expect(existsSync(path.join(distDir, 'sitemap.xml'))).toBe(true);
    expect(existsSync(path.join(distDir, 'site.webmanifest'))).toBe(true);
  });

  it('emits asset URLs under the repository base path', async () => {
    await buildSite(ownerIdentity);
    const html = readDist('index.html');
    // The Vite base path must prefix every bundled asset reference.
    expect(html).toContain('src="/sarish-portfolio/assets/');
    expect(html).not.toMatch(/src="\/assets\//);
    expect(html).not.toMatch(/href="\/assets\//);
  });

  it('bakes the sitemap, robots, and manifest from site config', async () => {
    await buildSite(ownerIdentity);
    expect(readDist('sitemap.xml')).toContain('https://rvsarish.github.io/sarish-portfolio/');
    expect(readDist('robots.txt')).toContain('https://rvsarish.github.io/sarish-portfolio/sitemap.xml');
    expect(readDist('site.webmanifest')).not.toMatch(/%SITE_/);
  });

  it('resolves no metadata placeholders in the built html', async () => {
    await buildSite(ownerIdentity);
    expect(readDist('index.html')).not.toMatch(/%SITE_[A-Z_]+%/);
  });
});

describe('fork simulation (T-6)', () => {
  it('builds as a stranger with no upstream identity in the output', async () => {
    await buildSite({
      GITHUB_ACTIONS: 'true',
      GITHUB_REPOSITORY: 'stranger/their-repo',
      SITE_URL: 'https://stranger.example.com',
    });

    const html = readDist('index.html');
    const sitemap = readDist('sitemap.xml');
    const robots = readDist('robots.txt');
    const manifest = readDist('site.webmanifest');

    // Deployment identity must follow the fork, not the upstream repo.
    expect(html).toContain('src="/their-repo/assets/');
    expect(sitemap).toContain('https://stranger.example.com/');
    expect(robots).toContain('https://stranger.example.com/sitemap.xml');

    // The fork's output must not carry the author's deployment identity.
    // (Personal-name strings legitimately remain in content data — this
    // asserts the deployment identity, which is what breaks a fork.)
    for (const [name, output] of [['html', html], ['sitemap', sitemap], ['robots', robots], ['manifest', manifest]] as const) {
      expect(output, `${name} output`).not.toContain('rvsarish.github.io');
      expect(output, `${name} output`).not.toContain('/sarish-portfolio/');
    }
  });
});

// Keep the imported config referenced so the import is not dead weight —
// it documents that these tests build with the repo's real Vite config.
