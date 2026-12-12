import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { siteContent } from './src/data/data';
import { transformMetadata } from './src/metadata';
import { siteConfig, sitePageUrl } from './src/site.config';

/** Put editorial metadata in static HTML for search and social crawlers. */
function contentMetadata(): Plugin {
  return { name: 'content-metadata', transformIndexHtml: (html) => transformMetadata(html, siteContent) };
}

/**
 * Generate deployment-coupled static files (sitemap, robots, webmanifest)
 * from site.config.ts + data.ts so a fork never edits them by hand. The
 * checked-in copies under public/ are kept as the local-dev fallback and
 * stay in sync because this plugin overwrites them at build time.
 */
function generatedDeploymentFiles(): Plugin {
  const pageUrl = sitePageUrl;
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${pageUrl}</loc>\n    <changefreq>monthly</changefreq>\n    <priority>1.0</priority>\n  </url>\n</urlset>\n`;
  const robots = `User-agent: *\nAllow: /\n\nSitemap: ${pageUrl}sitemap.xml\n`;
  const manifest = JSON.stringify(
    {
      name: `${siteContent.profile.name} — ${siteContent.profile.role}`,
      short_name: siteContent.profile.name,
      description: siteContent.metadata.description,
      start_url: './',
      scope: './',
      display: 'standalone',
      background_color: '#0b0d11',
      theme_color: '#0b0d11',
      icons: [
        { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: 'favicon.svg', sizes: 'any', type: 'image/svg+xml' },
      ],
    },
    null,
    2,
  );
  const files: [string, string][] = [
    ['sitemap.xml', sitemap],
    ['robots.txt', robots],
    ['site.webmanifest', manifest],
  ];
  return {
    name: 'generate-deployment-files',
    apply: 'build',
    generateBundle() {
      for (const [fileName, source] of files) {
        this.emitFile({ type: 'asset', fileName, source });
      }
    },
  };
}

// The base path follows site.config.ts (env-var first, literal default
// second). GitHub Actions sets GITHUB_REPOSITORY, which resolves owner and
// repository automatically there; local development uses the same defaults.
const isPages = process.env.GITHUB_ACTIONS === 'true';

export default defineConfig({
  base: isPages ? siteConfig.base : '/',
  plugins: [react(), contentMetadata(), generatedDeploymentFiles()],
  server: {
    // Local machine only on both IPv4 and IPv6; fail on an unexpected port.
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
  },
  preview: {
    host: 'localhost',
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    // No styles are computed in these DOM tests.
    css: false,
  },
});
