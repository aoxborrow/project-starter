// The site's Worker on Cloudflare. The built pages are static assets, served without it
// (wrangler.jsonc): it runs for /api/*, and for an address that has no file.
import type { ErrorResponse, HealthResponse } from '@new-project/shared';

// Set by the first request: until one comes in, a Worker's clock stands at 1970
let startedAt: string | undefined;

function json(body: HealthResponse | ErrorResponse, status = 200) {
  return Response.json(body, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex',
    },
  });
}

export default {
  fetch(request: Request): Response {
    startedAt ??= new Date().toISOString();
    const { pathname } = new URL(request.url);
    if (pathname === '/api/health') return json({ ok: true, startedAt });
    if (pathname.startsWith('/api/')) {
      return json({ error: { code: 'not_found', message: 'Not found' } }, 404);
    }
    return new Response('Not found', { status: 404, headers: { 'X-Robots-Tag': 'noindex' } });
  },
};
