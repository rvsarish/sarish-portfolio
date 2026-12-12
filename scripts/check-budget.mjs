/**
 * Bundle budget gate — the performance budget as a test, not an aspiration.
 *
 * Runs against a built dist/ directory and fails (exit 1) when any budget
 * from ARCHITECTURE.md §5 is exceeded. Invoked by CI after `vite build`
 * (see .github/workflows/ci.yml) and available locally via
 * `npm run check:budget`.
 *
 * Why gzip -9: it is the deterministic, worst-case-ish compression any
 * real client will apply, and it is what the architecture measurements
 * were stated in.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const dist = path.resolve(process.argv[2] ?? 'dist');

if (!existsSync(dist)) {
  console.error(`budget: no dist/ at ${dist} — run a build first`);
  process.exit(1);
}

/** gzip -9 byte size of one file, using the platform gzip binary. */
function gzipSize(file) {
  return Number(execFileSync('gzip', ['-9', '-c', file], { maxBuffer: 64 * 1024 * 1024 }).length);
}

const entries = readdirSync(dist, { withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => {
    const file = path.join(dist, entry.name);
    return { name: entry.name, raw: statSync(file).size, gzip: gzipSize(file) };
  });

const assetDirs = ['assets', 'fonts'];
const nested = assetDirs.flatMap((dir) => {
  const dirPath = path.join(dist, dir);
  if (!existsSync(dirPath)) return [];
  return readdirSync(dirPath, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => {
      const file = path.join(dirPath, entry.name);
      return { name: `${dir}/${entry.name}`, raw: statSync(file).size, gzip: gzipSize(file) };
    });
});

const files = [...entries, ...nested];

const sum = (list, key) => list.reduce((total, file) => total + file[key], 0);

const js = files.filter((file) => file.name.endsWith('.js'));
const css = files.filter((file) => file.name.endsWith('.css'));
const html = files.filter((file) => file.name.endsWith('.html'));
// Critical images are the in-page content images (bundled under assets/).
// Favicons, install icons, and og-image.png serve browsers and social
// crawlers, not the first paint of the page, and are excluded.
const images = files.filter((file) => file.name.startsWith('assets/') && /\.(png|jpe?g|svg|webp|avif)$/.test(file.name));
// Fonts are same-origin, non-blocking (font-display: swap), and fetched
// lazily by unicode-range — they do not count against the critical path,
// but a runaway font directory should still fail loudly.
const fonts = files.filter((file) => /\.(woff2?|ttf|otf)$/.test(file.name));

/** Budget table: [label, budget bytes, actual bytes]. */
const rows = [
  ['JavaScript (gzip)', 100 * 1024, sum(js, 'gzip')],
  ['CSS (gzip)', 15 * 1024, sum(css, 'gzip')],
  ['HTML (gzip)', 4 * 1024, sum(html, 'gzip')],
  ['Images — in-page only (raw)', 40 * 1024, sum(images, 'raw')],
  ['Fonts directory (raw)', 512 * 1024, sum(fonts, 'raw')],
  ['Critical path: html+js+css (gzip)', 250 * 1024, sum(html, 'gzip') + sum(js, 'gzip') + sum(css, 'gzip')],
];

let failed = false;
console.log('bundle budget gate (dist/):');
for (const [label, budget, actual] of rows) {
  const ok = actual <= budget;
  if (!ok) failed = true;
  const kb = (bytes) => `${(bytes / 1024).toFixed(2)} KB`;
  console.log(`${ok ? '  ✓' : '  ✗'} ${label.padEnd(36)} ${kb(actual).padStart(10)} / ${kb(budget)}`);
}

if (failed) {
  console.error('\nbudget: FAILED — see the rows marked ✗');
  process.exit(1);
}
console.log('\nbudget: ok');
