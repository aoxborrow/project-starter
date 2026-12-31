// @vitest-environment node
import { PHASE_PRODUCTION_BUILD } from 'next/constants';

vi.mock('next/font/google', () => ({ Inter: () => ({ variable: '' }) }));

async function siteWith(ALLOW_INDEXING: boolean) {
  vi.resetModules();
  vi.doMock('@/indexing', () => ({ ALLOW_INDEXING }));
  const [{ metadata }, { default: config }, { default: robots }] = await Promise.all([
    import('@/app/layout'),
    import('@/next.config'),
    import('@/app/robots'),
  ]);
  const headers = await config(PHASE_PRODUCTION_BUILD).headers?.();
  return { metadata, headers, robots: robots() };
}

it('keeps every page and file out of search engines while indexing is off', async () => {
  const { metadata, headers } = await siteWith(false);
  expect(metadata.robots).toEqual({ index: false });
  expect(headers).toEqual([
    { source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex' }] },
  ]);
});

it('says nothing against indexing once it is on', async () => {
  const { metadata, headers } = await siteWith(true);
  expect(metadata.robots).toBeUndefined();
  expect(headers).toEqual([]);
});

it.each([false, true])('lets crawlers in with indexing %s', async allowed => {
  const { robots } = await siteWith(allowed);
  expect(robots).toEqual({ rules: { userAgent: '*', allow: '/' } });
});
