/**
 * Deployment identity for the site — the L0 layer. Everything that describes
 * WHERE the site is served and WHO owns it lives here and only here, so a
 * fork edits this file (plus the content file) and nothing else.
 *
 * Every value resolves an environment variable first and a literal default
 * second, so continuous integration can override without a file edit.
 */

interface SiteConfig {
  /** GitHub account or organization name, e.g. 'rvsarish'. */
  owner: string;
  /** Repository name, e.g. 'sarish-portfolio'. */
  repository: string;
  /**
   * Base path the site is served under. Must match the served URL:
   * '/' for a user/organization root site, '/<repository>/' otherwise.
   */
  base: string;
  /** Absolute origin the site is served from, with no trailing slash. */
  siteUrl: string;
}

function resolveFromEnvironment(): Partial<SiteConfig> {
  // GITHUB_REPOSITORY is '<owner>/<repository>' and is set on every GitHub
  // Actions run, so the deploy pipeline is correct without a file edit.
  const githubRepository = process.env['GITHUB_REPOSITORY'];
  const parsed = githubRepository?.split('/');
  return {
    owner: parsed?.[0],
    repository: parsed?.[1],
    base: process.env['SITE_BASE'],
    siteUrl: process.env['SITE_URL'],
  };
}

function normalizeBase(owner: string, repository: string): string {
  // A repository named '<owner>.github.io' is served at the domain root.
  return repository === `${owner}.github.io` ? '/' : `/${repository}/`;
}

const resolved = resolveFromEnvironment();

const owner = resolved.owner ?? 'rvsarish';
const repository = resolved.repository ?? 'sarish-portfolio';
const base = resolved.base ?? normalizeBase(owner, repository);
const siteUrl = resolved.siteUrl ?? `https://${owner}.github.io${base === '/' ? '' : base.replace(/\/$/, '')}`;

export const siteConfig: SiteConfig = { owner, repository, base, siteUrl };

/** Absolute URL of the single page this site serves. */
export const sitePageUrl = `${siteConfig.siteUrl.replace(/\/$/, '')}/`;
