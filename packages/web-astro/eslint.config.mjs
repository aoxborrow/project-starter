import astro from 'eslint-plugin-astro';
import betterTailwindcss from 'eslint-plugin-better-tailwindcss';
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

const NO_EXAMPLES = {
  group: ['@/components/examples', '@/components/examples/**'],
  message: 'Only /stylebook shows the examples: no build has their classes.',
};

export default defineConfig(
  // fulldev/ui's examples, which only /stylebook shows, kept as the CLI wrote them
  { ignores: ['src/components/examples/**'] },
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
    // .ts too: fulldev/ui keeps a component's variants in one (button-variants.ts)
    files: ['**/*.{ts,astro}'],
    extends: [betterTailwindcss.configs.recommended],
    settings: { 'better-tailwindcss': { entryPoint: 'src/styles/globals.css' } },
    rules: {
      'better-tailwindcss/enforce-consistent-line-wrapping': 'off',
      // dark:same is the marker for a gray or white that stays as it is in dark mode
      // (eslint/theme-colors.mjs), which Tailwind generates nothing for
      'better-tailwindcss/no-unknown-classes': ['error', { ignore: ['dark:same'] }],
    },
  },
  // buttonVariants() and badgeVariants() give a class list with classes that disagree: the base
  // sets border-transparent and the outline variant border-border, and which one applies is up to
  // the stylesheet's order. cn() drops the earlier of two that set the same thing, which is what
  // <Button> and <Badge> do themselves. So outside components/ui a variants call is always an
  // argument of cn()
  {
    files: ['**/*.{ts,astro}'],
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
  // (eslint/theme-colors.mjs), and a class under dark: only sets a color (eslint/dark-colors.mjs)
  {
    files: ['**/*.{ts,astro}'],
    ignores: ['eslint/**'],
    plugins: { site: sitePlugin },
    rules: { 'site/theme-colors': 'error', 'site/dark-colors': 'error' },
  },
  // three stock components, kept as the CLI wrote them: the avatar's edge is a blend mode under
  // dark:, the slider's thumb is white in both themes, and the checkbox sets its checked color twice
  {
    files: ['src/components/ui/avatar/avatar.astro'],
    rules: { 'site/dark-colors': 'off' },
  },
  {
    files: ['src/components/ui/slider/slider.astro'],
    rules: { 'site/theme-colors': 'off' },
  },
  {
    files: ['src/components/ui/checkbox/checkbox.astro'],
    rules: { 'better-tailwindcss/no-conflicting-classes': 'off' },
  },
  {
    files: ['**/*.{ts,astro}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [...RESTRICTED_IMPORTS, NO_EXAMPLES] }],
    },
  },
  {
    // The stock components stand alone: each other, lib, and packages
    files: ['src/components/ui/**/*.{ts,astro}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            ...RESTRICTED_IMPORTS,
            {
              regex: '^@/(?!components/ui/|lib/)',
              message: 'A component in components/ui imports only components/ui and lib.',
            },
          ],
        },
      ],
    },
  }
);
