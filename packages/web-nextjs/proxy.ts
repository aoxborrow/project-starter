import { NextResponse, type NextRequest } from 'next/server';

// Same-origin backend proxy: forwards /api/* to the backend with the prefix stripped, so the
// browser never needs the backend's address. BACKEND_URL is read per request, not at build time.
function backendUrl(): string {
  const url = process.env.BACKEND_URL;
  if (url) return url;
  if (process.env.NODE_ENV === 'production') throw new Error('BACKEND_URL is not set');
  return 'http://localhost:4001';
}

export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const target = new URL(backendUrl());
  target.pathname = pathname.replace(/^\/api/, '');
  target.search = search;
  return NextResponse.rewrite(target);
}

export const config = {
  matcher: ['/api/:path+'],
};
