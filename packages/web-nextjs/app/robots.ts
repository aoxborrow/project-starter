import type { MetadataRoute } from 'next';

// Crawling is allowed even while the site is hidden (indexing.ts), and has to be: a crawler that
// robots.txt turns away never sees the noindex, and can still list an address it found elsewhere
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/' } };
}
