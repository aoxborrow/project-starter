import eslint from '@eslint/js';
import { defineConfig } from 'eslint/config';
import prettierConfig from 'eslint-config-prettier/flat';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const ignores = [
  '**/node_modules/**',
  '**/.next/**',
  '**/.astro/**',
  // Only at the top of the package: a source folder named build, dist or out is linted
  'out/**',
  'dist/**',
  'build/**',
  '**/public/**',
  '**/next-env.d.ts',
];

// Shared by every package. It knows no framework: a package passes its framework's own configs in
// `configs`. Formatting is left to prettier, and warnings fail the lint scripts too.
export function createEslintConfig({ dirname, env = 'node', configs = [] }) {
  return defineConfig(
    { ignores },
    {
      files: ['**/*.{js,mjs,cjs,ts,jsx,tsx}'],
      extends: [
        eslint.configs.recommended,
        tseslint.configs.recommendedTypeChecked,
        ...configs,
        prettierConfig,
      ],
      languageOptions: {
        parserOptions: {
          tsconfigRootDir: dirname,
          project: ['./tsconfig.json'],
        },
        globals: env === 'browser' ? globals.browser : globals.node,
      },
      rules: {
        // Allow async functions as JSX event handlers
        '@typescript-eslint/no-misused-promises': [
          'error',
          { checksVoidReturn: { attributes: false } },
        ],
      },
    },
    {
      // Tests and scripts skip the rules that need type information
      files: ['**/scripts/**', '**/*.test.{ts,tsx}'],
      extends: [tseslint.configs.disableTypeChecked],
      rules: { '@typescript-eslint/no-explicit-any': 'off' },
    },
    {
      // No tsconfig covers plain JS, so bring back the core rules typescript-eslint leaves to tsc
      files: ['**/*.{js,mjs,cjs}'],
      extends: [tseslint.configs.disableTypeChecked],
      rules: { ...eslint.configs.recommended.rules, 'no-unused-vars': 'off' },
    }
  );
}
