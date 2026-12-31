import astro from 'eslint-plugin-astro';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';
import { createEslintConfig } from '../../eslint.config.base.mjs';

export default defineConfig(
  createEslintConfig({ dirname: import.meta.dirname, env: 'browser' }),
  astro.configs.recommended,
  {
    // `astro check` checks the types in .astro files, so here they get the rules that need none
    files: ['**/*.astro'],
    languageOptions: { parserOptions: { parser: tseslint.parser } },
  },
  {
    // a <script> in an .astro file is linted as a file of its own, which no tsconfig covers
    files: ['**/*.astro/*.{js,ts}'],
    extends: [tseslint.configs.disableTypeChecked],
  },
  {
    files: ['**/*.{ts,astro}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['../*'], message: 'Import with the @/ alias.' },
            // `yarn lint:boundaries` says the same, but doesn't read .astro files
            {
              group: ['@new-project/edge', '@new-project/edge/*'],
              message: 'The site reaches the edge only over HTTP.',
            },
          ],
        },
      ],
    },
  }
);
