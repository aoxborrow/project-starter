import { defineConfig } from 'eslint/config';
import { createEslintConfig } from '../../eslint.config.base.mjs';

export default defineConfig(
  // what `wrangler dev` leaves behind
  { ignores: ['.wrangler/**'] },
  createEslintConfig({ dirname: import.meta.dirname })
);
