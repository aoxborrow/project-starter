import { readFileSync } from 'node:fs';

// The root's settings, and the plugin that formats .astro files
const root = JSON.parse(readFileSync(new URL('../../.prettierrc', import.meta.url), 'utf8'));

export default {
  ...root,
  plugins: ['prettier-plugin-astro'],
  overrides: [{ files: '*.astro', options: { parser: 'astro' } }],
};
