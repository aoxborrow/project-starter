import { healthResponseSchema, type HealthResponse } from '@new-project/shared';

// Browser calls go to the same-origin /api proxy (proxy.ts)
export async function fetchHealth(signal?: AbortSignal): Promise<HealthResponse> {
  const res = await fetch('/api/health', { signal });
  if (!res.ok) throw new Error(`Backend returned ${res.status}`);
  return healthResponseSchema.parse(await res.json());
}
