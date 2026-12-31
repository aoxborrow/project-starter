import type { StylebookConfig } from '@aoxborrow/stylebook/scan';

// what /stylebook shows (app/stylebook). The rest is the stylebook's defaults, which are a shadcn
// project's folders
const config: StylebookConfig = {
  title: 'new-project',
  patterns: ['app/stylebook/patterns'],
  colors: { palettes: 'tailwind.colors.js' },
  // the package's own stories can't load on a Next.js route, so each stock component has a copy
  // beside it (`ui:stories <name>`), and the stylebook's check reports one without. `ui:stories`
  // sets STOCK_STORIES because stylebook 0.2.1 copies nothing while this is off
  stockStories: process.env.STOCK_STORIES === '1',
};

export default config;
