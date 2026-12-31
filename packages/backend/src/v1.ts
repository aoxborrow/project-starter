// The public /v1 API
import { zValidator } from '@hono/zod-validator';
import { helloQuerySchema, type ErrorResponse, type HelloResponse } from '@new-project/shared';
import { Hono } from 'hono';
import type { LogVariables } from '@/middleware';

export const v1 = new Hono<LogVariables>();

v1.get(
  '/hello',
  zValidator('query', helloQuerySchema, (result, c) => {
    if (!result.success) {
      const message = result.error.issues
        .map(issue => `${issue.path.join('.')}: ${issue.message}`)
        .join('; ');
      return c.json({ error: { code: 'invalid_request', message } } satisfies ErrorResponse, 400);
    }
  }),
  c => {
    const { name } = c.req.valid('query');
    return c.json({ message: `Hello, ${name}!` } satisfies HelloResponse);
  }
);
