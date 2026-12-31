import type { StylebookConfig } from '@aoxborrow/stylebook/scan';

// what /stylebook shows. The rest is the stylebook's defaults, which are a shadcn project's folders
const config: StylebookConfig = {
  title: 'new-project',
  patterns: ['src/stylebook/patterns'],
  colors: { palettes: 'tailwind.colors.js' },
  css: ['src/stylebook/stylebook.css'],
};

export default config;
