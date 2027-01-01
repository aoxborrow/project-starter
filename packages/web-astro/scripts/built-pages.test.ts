// The two checks that `yarn build` runs on the built pages
import { randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { brokenLinks, invalidHtml } from './check-pages';
import { measure, overLimit } from './page-weight';

let dist: string;
beforeEach(() => {
  dist = mkdtempSync(path.join(tmpdir(), 'built-pages-'));
});
afterEach(() => rmSync(dist, { recursive: true }));

function write(file: string, content: string) {
  mkdirSync(path.dirname(path.join(dist, file)), { recursive: true });
  writeFileSync(path.join(dist, file), content);
}
// gzip can't shrink random bytes by more than the hex they are written in
const script = (kb: number) => `/*${randomBytes(kb * 1024).toString('hex')}*/`;

it('weighs what a page loads first, and not its lazy chunks', () => {
  write('_astro/page.js', `import{a}from"./shared.js";import("./lazy.js");${script(10)}`);
  write('_astro/shared.js', script(20));
  write('_astro/lazy.js', script(90));
  write('_astro/island.js', `import"./shared.js";${script(5)}`);
  write('_astro/client.js', script(5));
  write('index.html', '<script type="module" src="/_astro/page.js?v=1"></script>');
  write(
    'blog/relative.html',
    '<script src="../_astro/shared.js"></script><script src="https://example.com/x.js"></script>'
  );
  write(
    'blog/plain.html',
    '<p>No script</p><script type="application/ld+json">{}</script><!-- <script src="/gone.js"></script> -->'
  );
  write(
    'inline.html',
    `<script type="module">import"/_astro/shared.js";// import "./gone.js"\nconst text = 'import "./gone.js"';${script(3)}</script>`
  );
  write(
    'island.html',
    '<astro-island component-url="/_astro/island.js" renderer-url="/_astro/client.js" client="load"></astro-island>'
  );

  const js = Object.fromEntries(measure(dist).map(page => [page.route, Math.round(page.js)]));
  expect(Object.keys(js)).toEqual(['/', '/blog/plain', '/blog/relative', '/inline', '/island']);
  expect(js['/blog/plain']).toBe(0);
  expect(js['/blog/relative']).toBeGreaterThanOrEqual(20);
  expect(js['/']).toBeGreaterThanOrEqual(30);
  expect(js['/']).toBeLessThan(40);
  expect(js['/inline']).toBeGreaterThanOrEqual(23);
  expect(js['/island']).toBeGreaterThanOrEqual(30);
  expect(js['/island']).toBeLessThan(40);
});

it('fails a page over its limit, unless the page has an exception', () => {
  const limits = { js: 50, html: 40 };
  const pages = [{ route: '/map', js: 90, html: 41 }];
  expect(overLimit(pages, limits, {})).toHaveLength(2);
  expect(overLimit(pages, limits, { '/map': { js: 100 } })).toEqual([
    '/map: 41.0 KB of HTML, over 40',
  ]);
  expect(overLimit([{ route: '/', js: 50, html: 40 }], limits, {})).toEqual([]);
  expect(overLimit([], limits, { '/gone': { js: 100 } })).toHaveLength(1);
});

it('finds the links that lead nowhere', () => {
  write('icon.svg', '<svg></svg>');
  write('about.html', '<h2 id="team">Team</h2><a href="#team">ok</a><a href="./">ok</a>');
  write(
    'index.html',
    `<img src="/icon.svg"><a class="x" href="/about?a=1&amp;b=2">ok</a><a href="/about#team">ok</a>
    <a href="#top">ok</a><a href="/api/health">ok</a><a href="https://example.com/x">ok</a>
    <a href="mailto:me@example.com">ok</a><code>&lt;a href="/shown"&gt;</code>
    <script>const html = '<a href="/script">';</script>
    <a href="/gone">1</a><a href="/about/">2</a><a href="/about#gone">3</a><img src="/gone.png">`
  );
  expect(brokenLinks(dist)).toEqual([
    '/ links to /gone',
    '/ links to /about/',
    '/ links to /about#gone',
    '/ links to /gone.png',
  ]);
});

it('finds HTML that is not valid', async () => {
  const page = (body: string) =>
    `<!DOCTYPE html><html lang="en"><head><title>A page</title></head><body>${body}</body></html>`;
  write('index.html', page('<p>Fine</p>'));
  expect(await invalidHtml(dist)).toEqual([]);
  // as a stock dialog and switch are written
  write(
    'index.html',
    page(
      '<div style="z-index: 1">Fine</div><button type="button" role="switch" aria-checked="false" id="on"></button><label for="on">On</label>'
    )
  );
  expect(await invalidHtml(dist)).toEqual([]);
  write('index.html', page('<p><div>Not fine</div></p>'));
  expect(await invalidHtml(dist)).not.toEqual([]);
});
