import { errorResponseSchema, healthResponseSchema } from '@new-project/shared';
import worker from './index';

const get = (path: string) => worker.fetch(new Request(`https://example.com${path}`));

it('reports health', async () => {
  const res = get('/api/health');
  expect(res.status).toBe(200);
  expect(healthResponseSchema.parse(await res.json()).ok).toBe(true);
});

it('answers an unknown API path with a JSON 404', async () => {
  const res = get('/api/nope');
  expect(res.status).toBe(404);
  expect(errorResponseSchema.parse(await res.json()).error.code).toBe('not_found');
});

it('answers any other address with a plain 404', async () => {
  const res = get('/nope');
  expect(res.status).toBe(404);
  expect(await res.text()).toBe('Not found');
});

it.each(['/api/health', '/api/nope', '/nope'])('keeps %s out of search engines', path => {
  expect(get(path).headers.get('X-Robots-Tag')).toBe('noindex');
});
