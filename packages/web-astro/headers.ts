// The headers of every page and file, as the _headers file that Cloudflare reads next to them in
// dist. The build writes it (astro.config.ts). The Worker sets its own (packages/edge).
export function headersFile(allowIndexing: boolean): string {
  const rules: [address: string, headers: string[]][] = [
    [
      '/*',
      [
        'X-Content-Type-Options: nosniff',
        'X-Frame-Options: DENY',
        'Referrer-Policy: strict-origin-when-cross-origin',
      ],
    ],
    // a file here has a new name whenever its content changes
    ['/_astro/*', ['Cache-Control: public, max-age=31536000, immutable']],
    // the pages say it in a meta tag too (src/layouts/Base.astro). A header also covers what isn't
    // a page: an image, a PDF. The site's workers.dev addresses stay hidden after launch
    [allowIndexing ? 'https://:worker.:account.workers.dev/*' : '/*', ['X-Robots-Tag: noindex']],
  ];
  return rules.map(([address, headers]) => [address, ...headers].join('\n  ')).join('\n\n') + '\n';
}
