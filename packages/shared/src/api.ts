// The contract between the site and the backend: the backend validates input with these schemas
// and the site parses responses with them
import { z } from 'zod';

export const healthResponseSchema = z.object({
  ok: z.literal(true),
  startedAt: z.iso.datetime(),
});
export type HealthResponse = z.infer<typeof healthResponseSchema>;

export const helloQuerySchema = z.object({
  name: z.string().trim().min(1).max(100).default('world'),
});
export type HelloQuery = z.infer<typeof helloQuerySchema>;

export const helloResponseSchema = z.object({
  message: z.string(),
});
export type HelloResponse = z.infer<typeof helloResponseSchema>;

// Every error the backend returns has this shape
export const errorResponseSchema = z.object({
  error: z.object({
    code: z.enum(['invalid_request', 'not_found', 'internal_error']),
    message: z.string(),
  }),
});
export type ErrorResponse = z.infer<typeof errorResponseSchema>;
