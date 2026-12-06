import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { siteContent } from './src/assets/data';
import { transformMetadata } from './src/metadata';

/** Put editorial metadata in static HTML for search and social crawlers. */
function contentMetadata(): Plugin {
  return { name: 'content-metadata', transformIndexHtml: (html) => transformMetadata(html, siteContent) };
}

// GitHub Actions sets GITHUB_ACTIONS=true. Use the repository subpath there;
// local development and preview use root paths.
const isPages = process.env.GITHUB_ACTIONS === 'true';

export default defineConfig({
  base: isPages ? '/sarish-portfolio/' : '/',
  plugins: [react(), contentMetadata()],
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
