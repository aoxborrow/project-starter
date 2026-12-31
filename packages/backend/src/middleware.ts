import { createMiddleware } from 'hono/factory';
import type { Logger } from 'pino';
import { logger } from '@/logger';

// A scoped child logger, available to handlers as `c.var.log`
export type LogVariables = {
  Variables: {
    log: Logger;
  };
};

// Emits one structured line per request: method, path, status and duration
export const requestLogger = createMiddleware<LogVariables>(async (c, next) => {
  const log = logger.child({ method: c.req.method, path: c.req.path });
  c.set('log', log);

  const start = performance.now();
  await next();

  log.info({ status: c.res.status, ms: Math.round(performance.now() - start) }, 'request');
});
