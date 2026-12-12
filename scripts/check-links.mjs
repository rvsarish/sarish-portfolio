/**
 * Link-check gate — every external URL in the built site must resolve.
 *
 * Parses the built dist/index.html (which contains every external href:
 * canonical, og:url, JSON-LD sameAs, noscript fallback links) and
 * HEAD-requests each unique destination. Known non-verifiable
 * destinations are skipped with a documented reason. Run after
 * `npm run build`; wired into `npm run check` and CI.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';

const dist = path.resolve(process.argv[2] ?? 'dist');
const html = readFileSync(path.join(dist, 'index.html'), 'utf8');

// The site's own deployment URL (canonical, og:url, og:image) is a
// self-reference, not an external destination — checking it here would
// fail on every commit that improves a not-yet-deployed site.
const ownOrigin = (() => {
  const canonical = html.match(/rel="canonical" href="(https?:\/\/[^"]+)"/);
  return canonical ? new URL(canonical[1]).origin : null;
})();

const SKIPPED = {
  // LinkedIn returns HTTP 999 to non-browser clients; unverifiable by gate.
  'linkedin.com': 'LinkedIn rejects non-browser requests (HTTP 999)',
  // LeetCode returns HTTP 403 to non-browser clients (bot protection).
  'leetcode.com': 'LeetCode rejects non-browser requests (HTTP 403)',
};

const urls = new Set();
for (const match of html.matchAll(/href="(https?:\/\/[^"]+)"/g)) urls.add(match[1]);
// JSON-LD sameAs destinations also appear as hrefs in the visible page, so
// the attribute scan above is the complete set of external destinations.
// https:// URLs inside the JSON-LD payload:
for (const match of html.matchAll(/"https?:\/\/[^"]+"/g)) urls.add(match[0].slice(1, -1));

const external = [...urls].filter((url) => {
  try {
    const target = new URL(url);
    if (!target.protocol.startsWith('http')) return false;
    if (ownOrigin && target.origin === ownOrigin) return false;
    return true;
  } catch {
    return false;
  }
});

if (external.length === 0) {
  console.error('links: no external URLs found in dist/index.html — extraction is broken');
  process.exit(1);
}

let failed = false;
console.log(`link gate: checking ${external.length} external destination(s)…`);

for (const url of external) {
  const host = new URL(url).hostname.replace(/^www\./, '');
  const skip = Object.entries(SKIPPED).find(([domain]) => host.endsWith(domain));
  if (skip) {
    console.log(`  - ${url} (skipped: ${skip[1]})`);
    continue;
  }
  try {
    let response = await fetch(url, { method: 'HEAD', redirect: 'follow' });
    // Some hosts reject HEAD; retry with GET before failing.
    if (!response.ok) response = await fetch(url, { redirect: 'follow' });
    if (response.ok) {
      console.log(`  ✓ ${url} (${response.status})`);
    } else {
      failed = true;
      console.log(`  ✗ ${url} (${response.status})`);
    }
  } catch (error) {
    failed = true;
    console.log(`  ✗ ${url} (${error instanceof Error ? error.message : 'network error'})`);
  }
}

if (failed) {
  console.error('\nlinks: FAILED — a destination in the built page is broken');
  process.exit(1);
}
console.log('\nlinks: ok');
