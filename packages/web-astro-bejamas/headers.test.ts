import { headersFile } from './headers';

it('keeps every page and file out of search engines while indexing is off', () => {
  expect(headersFile(false)).toContain('\n/*\n  X-Robots-Tag: noindex\n');
});

it('keeps only the workers.dev addresses out once indexing is on', () => {
  const file = headersFile(true);
  expect(file.match(/noindex/g)).toHaveLength(1);
  expect(file).toContain('https://:worker.:account.workers.dev/*\n  X-Robots-Tag: noindex\n');
});
