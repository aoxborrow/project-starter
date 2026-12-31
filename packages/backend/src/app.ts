// The backend's HTTP transport: one Hono app, started by ./server. Routes are mounted here.
import type { ErrorResponse, HealthResponse } from '@new-project/shared';
import { Hono } from 'hono';
import { logger } from '@/logger';
import { requestLogger, type LogVariables } from '@/middleware';
import { v1 } from '@/v1';

const startedAt = new Date().toISOString();

export const app = new Hono<LogVariables>();

app.use(requestLogger);

app.get('/health', c =>
  c.json({
    ok: true,
    startedAt,
  } satisfies HealthResponse)
);

app.route('/v1', v1);

app.notFound(c =>
  c.json({ error: { code: 'not_found', message: 'Not found' } } satisfies ErrorResponse, 404)
);

app.onError((err, c) => {
  logger.error({ err, method: c.req.method, path: c.req.path }, 'unhandled error');
  return c.json(
    {
      error: { code: 'internal_error', message: 'Something went wrong' },
    } satisfies ErrorResponse,
    500
  );
});
