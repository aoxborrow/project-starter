// Every speed limit of the site, in one place. Going over one is a failure, never a warning. When
// that happens, look for an obvious cause, and if there is none ask before raising the limit
// (the root README, Speed checks): don't bend the code to fit under it.

// What a page may weigh, in KB gzipped: the JavaScript it loads before anyone clicks, and its
// HTML. `yarn build` checks it
export const PAGE_WEIGHT = { js: 300, html: 40 };

// A page that may weigh more, by its route: '/map': { js: 400 } or '/blog/[slug]': { html: 60 }
export const PAGE_WEIGHT_EXCEPTIONS: Record<string, Partial<typeof PAGE_WEIGHT>> = {};

// The pages `yarn lighthouse` measures, each three times
export const LIGHTHOUSE_PAGES = ['/'];

// Scores are out of 100 and the least a page may get. Times are the most it may take, in ms
export const LIGHTHOUSE = {
  performance: 90,
  accessibility: 95,
  bestPractices: 95,
  seo: 100,
  largestContentfulPaint: 3000,
  cumulativeLayoutShift: 0.1,
  totalBlockingTime: 350,
};
