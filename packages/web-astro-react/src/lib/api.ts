import { healthResponseSchema, type HealthResponse } from '@new-project/shared';

// Browser calls go to /api on the site's own address, which packages/edge answers
export async function fetchHealth(signal?: AbortSignal): Promise<HealthResponse> {
  const res = await fetch('/api/health', { signal });
  if (!res.ok) throw new Error(`The API returned ${res.status}`);
  return healthResponseSchema.parse(await res.json());
}
