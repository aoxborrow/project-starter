// Structured logger: JSON lines in production, pretty-printed in local dev, silent under test.
// LOG_LEVEL overrides the level everywhere
import { pino, type Logger } from 'pino';

const isDev = process.env.NODE_ENV === 'development';
const defaultLevel = process.env.NODE_ENV === 'test' ? 'silent' : 'info';

export const logger: Logger = pino({
  level: process.env.LOG_LEVEL ?? defaultLevel,
  ...(isDev ? { transport: { target: 'pino-pretty' } } : {}),
});
