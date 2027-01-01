import type { StylebookConfig } from '@aoxborrow/stylebook/scan';

// what /stylebook shows. The rest is the stylebook's defaults
const config: StylebookConfig = {
  title: 'new-project',
  colors: { theme: 'src/styles/theme.css', palettes: 'tailwind.colors.js' },
  css: ['src/stylebook/stylebook.css'],
};

export default config;
