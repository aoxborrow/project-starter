import { writeFileSync } from 'node:fs';
import react from '@astrojs/react';
import stylebook from '@aoxborrow/stylebook/astro';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, fontProviders } from 'astro/config';
import { headersFile } from './headers';
import { ALLOW_INDEXING } from './indexing';

export default defineConfig({
  srcDir: './app',
  // plain files, with no adapter: packages/edge serves dist
  output: 'static',
  // /about is about.html, and no address ends in a slash
  trailingSlash: 'never',
  build: { format: 'file' },
  server: { port: 4000 },
  devToolbar: { enabled: false },
  // downloaded at build time and served by the site
  fonts: [
    {
      provider: fontProviders.google(),
      name: 'Inter',
      cssVariable: '--font-sans',
      weights: ['100 900'],
      styles: ['normal'],
      subsets: ['latin'],
    },
  ],
  integrations: [
    react(),
    // the design system, at /stylebook under `astro dev`. A build has none of it
    stylebook(),
    {
      name: 'headers',
      hooks: {
        'astro:build:done': ({ dir }) =>
          writeFileSync(new URL('_headers', dir), headersFile(ALLOW_INDEXING)),
      },
    },
  ],
  vite: {
    plugins: [tailwindcss()],
    // the dev server sends /api to the Worker (packages/edge), so the browser stays on one origin,
    // as it does in production
    server: { proxy: { '^/api/': 'http://localhost:4001' } },
  },
});
