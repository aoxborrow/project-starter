// Reads every built page and fails on a link that leads nowhere on the site, and on HTML that isn't
// valid. `yarn build` runs it. Links to other sites are not looked at.
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { HtmlValidate } from 'html-validate';
import { readPages, SITE } from './page-weight';

// A tag that names an address. Scripts and comments go first: what looks like a tag there isn't one
const NOT_TAGS = /(<script\b[^>]*>)[\s\S]*?<\/script>|<!--[\s\S]*?-->/g;
const LINK = /<[a-z][^>]*?\s(?:href|src)="([^"]*)"/g;
const ID = /<[a-z][^>]*?\sid="([^"]*)"/g;

export function brokenLinks(dist: string): string[] {
  const pages = readPages(dist).map(({ route, html }) => ({
    route,
    html: html.replace(NOT_TAGS, '$1'),
  }));
  const ids = new Map(
    pages.map(({ route, html }) => [route, new Set([...html.matchAll(ID)].map(match => match[1]))])
  );
  const isFile = (file: string) => existsSync(file) && statSync(file).isFile();

  return pages.flatMap(({ route, html }) =>
    [...html.matchAll(LINK)].flatMap(([, link = '']) => {
      const url = new URL(link.replaceAll('&amp;', '&'), SITE + route);
      // The API is the Worker's (packages/edge)
      if (url.origin !== SITE || url.pathname.startsWith('/api/')) return [];
      const address = decodeURIComponent(url.pathname);
      const id = decodeURIComponent(url.hash.slice(1));
      const page = ids.get(address);
      const found = page ? !id || id === 'top' || page.has(id) : isFile(path.join(dist, address));
      return found ? [] : [`${route} links to ${link}`];
    })
  );
}

export async function invalidHtml(dist: string): Promise<string[]> {
  const validator = new HtmlValidate({
    root: true,
    extends: ['html-validate:recommended', 'html-validate:document'],
    rules: {
      // asked only of a file from another site
      'require-sri': ['error', { target: 'crossorigin' }],
      // the stock components' own markup, which is valid: these are matters of style, and the last
      // one misses that a <label for> names a switch or a radio button
      'no-inline-style': 'off',
      'prefer-native-element': 'off',
      'presentation-role-style': 'off',
      'no-dup-class': 'off',
      'no-implicit-button-type': 'off',
      'text-content': 'off',
      // a bejamas/ui script gives these their role, or their form control, in the browser
      'aria-label-misuse': 'off',
      'valid-for': 'off',
      // the links of a pagination that lead nowhere
      'no-deprecated-aria-attr': 'off',
    },
  });
  const problems: string[] = [];
  for (const { route, html } of readPages(dist)) {
    const { results } = await validator.validateString(html);
    for (const { line, column, message, ruleId } of results.flatMap(result => result.messages)) {
      problems.push(`${route} (${line}:${column}): ${message} (${ruleId})`);
    }
  }
  return problems;
}

if (process.argv[1] === import.meta.filename) {
  const problems = [...brokenLinks('dist'), ...(await invalidHtml('dist'))];
  for (const problem of problems) console.error(problem);
  if (problems.length > 0) process.exit(1);
  console.log('\nNo broken links, and the HTML is valid');
}
