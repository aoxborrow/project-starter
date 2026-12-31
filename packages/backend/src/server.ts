// The long-lived server process. A host injects $PORT and routes to this process, so bind
// 0.0.0.0 and never hardcode the port. 4001 is the local default, clear of the 3000s that other
// projects on the same machine use.
import { serve } from '@hono/node-server';
import { app } from '@/app';
import { logger } from '@/logger';

const port = Number(process.env.PORT) || 4001;

const server = serve({ fetch: app.fetch, port, hostname: '0.0.0.0' }, info => {
  logger.info(`@new-project/backend listening on 0.0.0.0:${info.port}`);
});

// On a redeploy, stop accepting connections and let requests in flight finish. The timeout
// forces an exit if a connection hangs.
let shuttingDown = false;
function shutdown(signal: string): void {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info(`${signal} received, shutting down`);

  setTimeout(() => {
    logger.warn('shutdown timed out, forcing exit');
    process.exit(1);
  }, 10_000).unref();

  server.close(() => process.exit(0));
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
