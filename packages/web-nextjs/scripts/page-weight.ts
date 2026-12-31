// Weighs every built page and fails when one is over its limit (speed-limits.ts). `yarn build`
// runs it. It reads what `next build` wrote to .next, so a page rendered per request is weighed
// too, but for its HTML, which no build has.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { runInNewContext } from 'node:vm';
import { gzipSync } from 'node:zlib';
import { PAGE_WEIGHT, PAGE_WEIGHT_EXCEPTIONS } from '@/speed-limits';

interface PageWeight {
  route: string;
  // KB gzipped. A route that builds many pages has the HTML of its heaviest
  js: number;
  html?: number;
}

type Manifest = { entryJSFiles: Record<string, string[]> };

// The scripts a page starts with. A noModule script is for browsers too old for the rest
const SCRIPTS =
  /<script(?![^>]*noModule)[^>]* src="\/_next\/([^"?]+)|<link[^>]*as="script"[^>]* href="\/_next\/([^"?]+)/g;

export function measure(nextDir: string): PageWeight[] {
  const read = (file: string) => readFileSync(path.join(nextDir, file), 'utf8');
  const json = <T>(file: string) => JSON.parse(read(file)) as T;
  const kb = (content: string) => gzipSync(content, { level: 9 }).length / 1024;

  const { rootMainFiles } = json<{ rootMainFiles: string[] }>('build-manifest.json');
  const { routes: prerendered } = json<{ routes: Record<string, { srcRoute: string | null }> }>(
    'prerender-manifest.json'
  );

  return (
    Object.entries(json<Record<string, string>>('app-path-routes-manifest.json'))
      // /stylebook is only ever in a private preview (next.config.ts)
      .filter(([entry, route]) => entry.endsWith('/page') && !route.startsWith('/stylebook'))
      .map(([entry, route]) => {
        const context: { __RSC_MANIFEST?: Record<string, Manifest> } = {};
        runInNewContext(read(`server/app${entry}_client-reference-manifest.js`), {
          globalThis: context,
        });
        const manifest = context.__RSC_MANIFEST?.[entry];
        if (!manifest) throw new Error(`No client manifest for ${route}: has Next changed it?`);

        const html = Object.keys(prerendered)
          .filter(page => (prerendered[page]?.srcRoute ?? page) === route)
          .map(page => read(`server/app${page === '/' ? '/index' : page}.html`));
        const scripts = new Set([
          ...rootMainFiles,
          ...Object.values(manifest.entryJSFiles).flat(),
          ...html.flatMap(page => [...page.matchAll(SCRIPTS)].map(m => m[1] ?? m[2] ?? '')),
        ]);
        return {
          route,
          js: [...scripts].reduce((sum, file) => sum + kb(read(file)), 0),
          html: html.length > 0 ? Math.max(...html.map(kb)) : undefined,
        };
      })
      .sort((a, b) => a.route.localeCompare(b.route))
  );
}

export function overLimit(
  pages: PageWeight[],
  limits = PAGE_WEIGHT,
  exceptions = PAGE_WEIGHT_EXCEPTIONS
): string[] {
  const unknown = Object.keys(exceptions).filter(route => !pages.some(p => p.route === route));
  return [
    ...unknown.map(route => `${route} has an exception in speed-limits.ts, but is not a page`),
    ...pages.flatMap(({ route, js, html = 0 }) => {
      const limit = { ...limits, ...exceptions[route] };
      return [
        ...(js > limit.js ? [`${route}: ${js.toFixed(1)} KB of JavaScript, over ${limit.js}`] : []),
        ...(html > limit.html
          ? [`${route}: ${html.toFixed(1)} KB of HTML, over ${limit.html}`]
          : []),
      ];
    }),
  ];
}

if (process.argv[1] === import.meta.filename) {
  const pages = measure('.next');
  console.log('\nPage weight, KB gzipped:');
  for (const { route, js, html } of pages) {
    console.log(
      `  JS ${js.toFixed(1).padStart(6)}   HTML ${html?.toFixed(1).padStart(5) ?? '    -'}   ${route}`
    );
  }
  const problems = overLimit(pages);
  for (const problem of problems) console.error(`Over the limit: ${problem}`);
  if (problems.length > 0) process.exit(1);
}
