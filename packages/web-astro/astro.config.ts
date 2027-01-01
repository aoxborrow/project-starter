import { writeFileSync } from 'node:fs';
import stylebook from '@aoxborrow/stylebook/astro';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, fontProviders } from 'astro/config';
import { headersFile } from './headers';
import { ALLOW_INDEXING } from './src/indexing';

export default defineConfig({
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
    // /stylebook runs on Preact (react in package.json is an alias of it). Without this line the dev
    // server gives it two copies of Preact, and its stories have no height
    optimizeDeps: { include: ['react/jsx-runtime'] },
    // the dev server sends /api to the Worker (packages/edge), so the browser stays on one origin,
    // as it does in production. API_PORT moves both of them off port 4001
    server: { proxy: { '^/api/': `http://localhost:${process.env.API_PORT || '4001'}` } },
  },
});
