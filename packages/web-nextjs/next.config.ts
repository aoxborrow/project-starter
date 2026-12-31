import os from 'node:os';
import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';
import { ALLOW_INDEXING } from './indexing';

// /stylebook, the design system (app/stylebook), is routed by `next dev` only: its route file is a
// page.dev.tsx, which only the dev server's pageExtensions name, so a build has no /stylebook
// route. DEV_PAGES=1 builds it too, for a private preview of the stylebook to
// open on another device; the site's own deployment never sets it
const PAGE_EXTENSIONS = ['tsx', 'ts', 'jsx', 'js'];
const DEV_PAGE_EXTENSIONS = [
  ...PAGE_EXTENSIONS,
  ...PAGE_EXTENSIONS.map(extension => `dev.${extension}`),
];

// this machine's own addresses on the network, and its name. The dev server refuses its dev-only
// endpoints (live reload among them) to a page opened under any host but localhost, so a phone
// on the same Wi-Fi gets a page that never comes alive. Allowing the machine's own addresses
// lets http://<address>:4000 work from the phone
const OWN_HOSTS = [
  os.hostname(),
  ...Object.values(os.networkInterfaces()).flatMap(addresses =>
    (addresses ?? [])
      .filter(address => address.family === 'IPv4' && !address.internal)
      .map(address => address.address)
  ),
];

const nextConfig = (phase: string): NextConfig => ({
  reactStrictMode: true,
  reactCompiler: true,
  // Consumed as TypeScript source
  transpilePackages: ['@new-project/shared'],
  pageExtensions:
    phase === PHASE_DEVELOPMENT_SERVER || process.env.DEV_PAGES === '1'
      ? DEV_PAGE_EXTENSIONS
      : PAGE_EXTENSIONS,
  allowedDevOrigins: phase === PHASE_DEVELOPMENT_SERVER ? OWN_HOSTS : undefined,
  // the pages say it in their metadata too (app/layout.tsx). A header also covers what isn't a
  // page: an image, a PDF
  headers: () =>
    ALLOW_INDEXING
      ? []
      : [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex' }] }],
});

export default nextConfig;
