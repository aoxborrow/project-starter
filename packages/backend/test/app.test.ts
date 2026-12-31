import { errorResponseSchema, healthResponseSchema } from '@new-project/shared';
import { app } from '@/app';

describe('app', () => {
  it('reports health', async () => {
    const res = await app.request('/health');
    expect(res.status).toBe(200);
    expect(healthResponseSchema.parse(await res.json()).ok).toBe(true);
  });

  it('greets the world, or a name', async () => {
    expect(await (await app.request('/v1/hello')).json()).toEqual({ message: 'Hello, world!' });
    expect(await (await app.request('/v1/hello?name=Ada')).json()).toEqual({
      message: 'Hello, Ada!',
    });
  });

  it('rejects an invalid query', async () => {
    const res = await app.request('/v1/hello?name=');
    expect(res.status).toBe(400);
    expect(errorResponseSchema.parse(await res.json()).error.code).toBe('invalid_request');
  });

  it('returns a JSON 404', async () => {
    const res = await app.request('/nope');
    expect(res.status).toBe(404);
    expect(errorResponseSchema.parse(await res.json()).error.code).toBe('not_found');
  });
});
