// Package-boundary enforcement for the @new-project/* monorepo: a fast, type-info-free config that
// only rejects illegal cross-package imports, run via `yarn lint:boundaries`. It is separate
// from each package's own eslint config, which carries the heavy type-checked rules.
//
// The dependency graph:
//   shared  -> (nothing internal)   browser and server safe, no framework
//   backend -> shared               no framework of the site's
//   edge    -> shared               the same, on Cloudflare: a site has a backend or an edge
//   web     -> shared               reaches either only over HTTP
//
// The source may carry inline `eslint-disable` comments for rules that only the per-package configs
// know, so the script passes --no-inline-config, which ignores those comments.
import { defineConfig } from 'eslint/config';
import { builtinModules } from 'node:module';
import tseslint from 'typescript-eslint';

const common = {
  languageOptions: {
    parser: tseslint.parser,
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
};

const NO_BACKEND = {
  group: [
    '@new-project/backend',
    '@new-project/backend/*',
    '**/packages/backend/**',
    '**/../backend/**',
  ],
  message: 'Do not import @new-project/backend here. The site reaches the backend only over HTTP.',
};
const NO_EDGE = {
  group: ['@new-project/edge', '@new-project/edge/*', '**/packages/edge/**', '**/../edge/**'],
  message: 'Do not import @new-project/edge here. The site reaches the edge only over HTTP.',
};
const NO_WEB = {
  group: [
    '@new-project/web',
    '@new-project/web-*',
    '**/packages/web/**',
    '**/packages/web-*/**',
    '**/../web/**',
    '**/../web-*/**',
  ],
  message: 'Nothing imports @new-project/web: the site is a leaf of the graph.',
};
const NO_FRONTEND_FRAMEWORK = {
  group: ['next', '@next/*', 'react', 'react-dom', 'astro', 'astro:*', '@astrojs/*'],
  message:
    'The backend, the edge and shared stay framework-agnostic: no Next.js, React or Astro imports.',
};
const NO_HONO = {
  group: ['hono', 'hono/*', '@hono/*'],
  message: 'Hono belongs to the backend.',
};

// Shared ships to the browser, so it may not import Node core modules
const NODE_BUILTINS_MESSAGE = 'shared must be browser-safe: no Node.js core modules.';
const NODE_BUILTINS = builtinModules
  .filter(name => !name.startsWith('_') && !name.includes(':'))
  .map(name => ({ name, message: NODE_BUILTINS_MESSAGE }));
const NODE_PREFIX = { group: ['node:*', 'node:*/*'], message: NODE_BUILTINS_MESSAGE };

const restrict = (patterns, paths = []) => ['error', { paths, patterns }];

export default defineConfig(
  { ignores: ['**/node_modules/**', '**/.next/**', '**/.astro/**', '**/next-env.d.ts'] },
  {
    files: ['packages/shared/src/**/*.ts'],
    ...common,
    rules: {
      'no-restricted-imports': restrict(
        [NO_BACKEND, NO_EDGE, NO_WEB, NO_FRONTEND_FRAMEWORK, NO_HONO, NODE_PREFIX],
        NODE_BUILTINS
      ),
    },
  },
  {
    files: ['packages/backend/**/*.ts'],
    ...common,
    rules: { 'no-restricted-imports': restrict([NO_EDGE, NO_WEB, NO_FRONTEND_FRAMEWORK]) },
  },
  {
    files: ['packages/edge/**/*.ts'],
    ...common,
    rules: { 'no-restricted-imports': restrict([NO_BACKEND, NO_WEB, NO_FRONTEND_FRAMEWORK]) },
  },
  {
    files: ['packages/{web,web-*}/**/*.{ts,tsx}'],
    ...common,
    rules: { 'no-restricted-imports': restrict([NO_BACKEND, NO_EDGE, NO_HONO]) },
  }
);
