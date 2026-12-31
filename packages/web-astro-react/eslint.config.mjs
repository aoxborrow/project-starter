import astro from 'eslint-plugin-astro';
import betterTailwindcss from 'eslint-plugin-better-tailwindcss';
import reactHooks from 'eslint-plugin-react-hooks';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';
import { createEslintConfig } from '../../eslint.config.base.mjs';
import darkColors from './eslint/dark-colors.mjs';
import themeColors from './eslint/theme-colors.mjs';

// this package's own rules, as one plugin
const sitePlugin = { rules: { ...themeColors.rules, ...darkColors.rules } };

const RESTRICTED_IMPORTS = [
  { group: ['../*'], message: 'Import with the @/ alias.' },
  // `yarn lint:boundaries` says the same, but doesn't read .astro files
  {
    group: ['@new-project/edge', '@new-project/edge/*'],
    message: 'The site reaches the edge only over HTTP.',
  },
];

const NO_STYLEBOOK = {
  group: ['@/stylebook', '@/stylebook/**'],
  message: 'Only /stylebook imports from src/stylebook: no build has it.',
};

export default defineConfig(
  // the shadcn stock copies, kept as the CLI wrote them (scripts/ui-add.ts)
  { ignores: ['src/components/ui/.upstream/**'] },
  createEslintConfig({
    dirname: import.meta.dirname,
    env: 'browser',
    configs: [reactHooks.configs.flat['recommended-latest']],
  }),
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
    files: ['**/*.{tsx,astro}'],
    extends: [betterTailwindcss.configs.recommended],
    settings: {
      'better-tailwindcss': {
        entryPoint: 'src/styles/globals.css',
      },
    },
    rules: {
      'better-tailwindcss/enforce-consistent-line-wrapping': 'off',
      // shadcn's own cn- classes, which a stock component names for a style to hook; and
      // dark:same, the marker for a gray or white that stays as it is in dark mode
      // (eslint/theme-colors.mjs), which Tailwind generates nothing for
      'better-tailwindcss/no-unknown-classes': ['error', { ignore: ['dark:same', 'cn-.+'] }],
    },
  },
  // buttonVariants() and badgeVariants() give a class list with classes that disagree: the base
  // sets border-transparent and the outline variant border-input, and which one applies is up to
  // the stylesheet's order (the transparent one, so the outline goes). cn() drops the earlier of
  // two that set the same thing, which is what <Button> and <Badge> do themselves. So outside
  // components/ui a variants call is always an argument of cn()
  {
    files: ['**/*.{ts,tsx,astro}'],
    ignores: ['src/components/ui/**'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            ':not(CallExpression[callee.name="cn"]) > CallExpression[callee.name=/^[a-z]\\w*Variants$/]',
          message:
            'Pass the result through cn(): cn(buttonVariants({ … }), …). Used bare, the classes of its base and its variant conflict.',
        },
      ],
    },
  },
  // the two themes (README.md, UI): a raw gray or white needs a dark: partner or a token
  // (eslint/theme-colors.mjs), and a class under dark: only sets a color
  // (eslint/dark-colors.mjs). /stylebook is left out: its boards are shadcn's own
  {
    files: ['**/*.{ts,tsx,astro}'],
    ignores: ['src/stylebook/**', 'eslint/**'],
    plugins: { site: sitePlugin },
    rules: {
      'site/theme-colors': 'error',
      'site/dark-colors': 'error',
    },
  },
  // the stock avatar's edge is a hairline blended over the picture, darkening it on the light
  // page and lightening it on the dark one: a blend mode under dark:, kept as the CLI wrote it
  {
    files: ['src/components/ui/avatar.tsx'],
    rules: { 'site/dark-colors': 'off' },
  },
  // the stock slider's thumb is white on its track in both themes, kept as the CLI wrote it
  {
    files: ['src/components/ui/slider.tsx'],
    rules: { 'site/theme-colors': 'off' },
  },
  // the stock chart, which reads recharts' tooltip and legend payloads, typed any: the type
  // rules that follow an any around are off for it, as the stock copy is kept as written
  {
    files: ['src/components/ui/chart.tsx'],
    rules: {
      '@typescript-eslint/no-unsafe-argument': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/restrict-template-expressions': 'off',
    },
  },
  {
    files: ['**/*.{ts,tsx,astro}'],
    rules: { 'no-restricted-imports': ['error', { patterns: RESTRICTED_IMPORTS }] },
  },
  {
    // /stylebook is served by the dev server only, so nothing outside it depends on it
    files: ['**/*.{ts,tsx,astro}'],
    ignores: ['src/stylebook/**'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [...RESTRICTED_IMPORTS, NO_STYLEBOOK] }],
    },
  },
  {
    // The boards shadcn/create shows a theme on, copied from its repository and kept as written
    // (src/stylebook/patterns/shadcn/board.tsx): an import a card no longer uses stays
    files: ['src/stylebook/patterns/shadcn/board-*/**/*.tsx'],
    rules: { '@typescript-eslint/no-unused-vars': 'off' },
  },
  {
    // The stock components stand alone: each other, the hooks and lib, and packages
    files: ['src/components/ui/**/*.{ts,tsx}'],
    ignores: ['src/components/ui/**/*.test.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            ...RESTRICTED_IMPORTS,
            NO_STYLEBOOK,
            {
              regex: '^@/(?!components/ui/|hooks/|lib/)',
              message: 'A component in components/ui imports only components/ui, hooks and lib.',
            },
          ],
        },
      ],
    },
  }
);
