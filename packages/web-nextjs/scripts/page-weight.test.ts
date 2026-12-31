// @vitest-environment node
import { randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { measure, overLimit } from './page-weight';

const dir = mkdtempSync(path.join(tmpdir(), 'page-weight-'));
afterAll(() => rmSync(dir, { recursive: true }));

function write(file: string, content: unknown) {
  mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  writeFileSync(
    path.join(dir, file),
    typeof content === 'string' ? content : JSON.stringify(content)
  );
}
// gzip can't shrink random bytes by more than the hex they are written in
const script = (kb: number) => randomBytes(kb * 1024).toString('hex');
const manifest = (entry: string, files: string[]) =>
  `globalThis.__RSC_MANIFEST = globalThis.__RSC_MANIFEST || {}; globalThis.__RSC_MANIFEST[${JSON.stringify(entry)}] = ${JSON.stringify({ entryJSFiles: { page: files } })};`;

it('weighs what a page loads first, and not its lazy or legacy chunks', () => {
  for (const [name, kb] of Object.entries({ root: 10, page: 20, shown: 5, lazy: 90, legacy: 40 })) {
    write(`static/chunks/${name}.js`, script(kb));
  }
  write('build-manifest.json', { rootMainFiles: ['static/chunks/root.js'] });
  write('app-path-routes-manifest.json', {
    '/page': '/',
    '/blog/[slug]/page': '/blog/[slug]',
    '/user/[id]/page': '/user/[id]',
    '/icon.svg/route': '/icon.svg',
  });
  write('prerender-manifest.json', {
    routes: {
      '/': { srcRoute: '/' },
      '/blog/a': { srcRoute: '/blog/[slug]' },
      '/blog/b': { srcRoute: '/blog/[slug]' },
      '/icon.svg': { srcRoute: '/icon.svg' },
    },
  });
  for (const entry of ['/page', '/blog/[slug]/page', '/user/[id]/page']) {
    write(
      `server/app${entry}_client-reference-manifest.js`,
      manifest(entry, ['static/chunks/page.js'])
    );
  }
  write(
    'server/app/index.html',
    '<script src="/_next/static/chunks/root.js" async=""></script><link rel="preload" as="script" href="/_next/static/chunks/shown.js"/><script src="/_next/static/chunks/legacy.js" noModule=""></script>'
  );
  write('server/app/blog/a.html', script(1));
  write('server/app/blog/b.html', script(3));

  const pages = Object.fromEntries(measure(dir).map(page => [page.route, page]));
  expect(Object.keys(pages)).toEqual(['/', '/blog/[slug]', '/user/[id]']);
  expect(pages['/']?.js).toBeGreaterThan(35);
  expect(pages['/']?.js).toBeLessThan(45);
  expect(pages['/user/[id]']?.js).toBeLessThan(38);
  expect(pages['/user/[id]']?.html).toBeUndefined();
  expect(pages['/blog/[slug]']?.html).toBeGreaterThan(3);
});

it('fails a page over its limit, unless the page has an exception', () => {
  const limits = { js: 300, html: 40 };
  const pages = [{ route: '/map', js: 350, html: 41 }];
  expect(overLimit(pages, limits, {})).toHaveLength(2);
  expect(overLimit(pages, limits, { '/map': { js: 400 } })).toEqual([
    '/map: 41.0 KB of HTML, over 40',
  ]);
  expect(overLimit([{ route: '/', js: 300, html: 40 }], limits, {})).toEqual([]);
  expect(overLimit([], limits, { '/gone': { js: 400 } })).toHaveLength(1);
});
