// Weighs every built page and fails when one is over its limit (speed-limits.ts). `yarn build`
// runs it.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { init, parse } from 'es-module-lexer';
import { PAGE_WEIGHT, PAGE_WEIGHT_EXCEPTIONS } from '@/speed-limits';

interface PageWeight {
  route: string;
  // KB gzipped
  js: number;
  html: number;
}

// Stands in for the site's address, to read the links of a page as a browser does
export const SITE = 'http://site.invalid';

// The script files a page names: its own, and those of its islands
const SCRIPT_FILES = /<(?:script|astro-island)\b[^>]*>|<link\b[^>]*rel="modulepreload"[^>]*>/g;
const FILE = /\s(?:src|href|component-url|renderer-url|before-hydration-url)="([^"]+)"/g;
// A script written into the page, but for one that only holds data
const INLINE_SCRIPT =
  /<script(?![^>]*\bsrc=)(?![^>]*\stype="(?!module"|text\/javascript"))[^>]*>([\s\S]*?)<\/script>/g;

// The built pages: the address of each, and its HTML
export function readPages(dist: string): { route: string; html: string }[] {
  return readdirSync(dist, { recursive: true, encoding: 'utf8' })
    .filter(file => file.endsWith('.html'))
    .map(file => ({
      route: `/${file.replace(/(^|\/)index\.html$|\.html$/, '')}`,
      html: readFileSync(path.join(dist, file), 'utf8'),
    }))
    .sort((a, b) => a.route.localeCompare(b.route));
}

await init();

export function measure(dist: string): PageWeight[] {
  const kb = (content: string) => gzipSync(content, { level: 9 }).length / 1024;

  // Weighs a script, unless it is from another site, and what it imports up front
  function add(address: string, base: string, scripts: Map<string, number>) {
    const { origin, pathname, href } = new URL(address, base);
    if (origin !== SITE || scripts.has(pathname)) return;
    const source = readFileSync(path.join(dist, decodeURIComponent(pathname)), 'utf8');
    scripts.set(pathname, kb(source));
    addImports(source, href, scripts);
  }
  function addImports(source: string, base: string, scripts: Map<string, number>) {
    for (const { type, specifier } of parse(source)[0]) {
      // import('./map.js') loads later, so it doesn't count
      if (specifier && type !== 'dynamic') add(specifier, base, scripts);
    }
  }

  return readPages(dist).map(({ route, html }) => {
    const scripts = new Map<string, number>();
    // A script in a comment doesn't load
    const live = html.replace(/<!--[\s\S]*?-->/g, '');
    for (const [tag] of live.matchAll(SCRIPT_FILES)) {
      for (const [, address = ''] of tag.matchAll(FILE)) add(address, SITE + route, scripts);
    }
    const inline = [...live.matchAll(INLINE_SCRIPT)].map(match => match[1]).join('\n');
    addImports(inline, SITE + route, scripts);
    const js = [...scripts.values()].reduce((sum, size) => sum + size, inline ? kb(inline) : 0);
    return { route, js, html: kb(html) };
  });
}

export function overLimit(
  pages: PageWeight[],
  limits = PAGE_WEIGHT,
  exceptions = PAGE_WEIGHT_EXCEPTIONS
): string[] {
  const unknown = Object.keys(exceptions).filter(route => !pages.some(p => p.route === route));
  return [
    ...unknown.map(route => `${route} has an exception in speed-limits.ts, but is not a page`),
    ...pages.flatMap(({ route, js, html }) => {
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
  const pages = measure('dist');
  console.log('\nPage weight, KB gzipped:');
  for (const { route, js, html } of pages) {
    console.log(
      `  JS ${js.toFixed(1).padStart(6)}   HTML ${html.toFixed(1).padStart(5)}   ${route}`
    );
  }
  const problems = overLimit(pages);
  for (const problem of problems) console.error(`Over the limit: ${problem}`);
  if (problems.length > 0) process.exit(1);
}
