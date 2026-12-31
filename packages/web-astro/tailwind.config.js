import colors from './tailwind.colors.js';
import { colorVariablesPlugin } from './tailwind.utils.js';

// the part of the Tailwind setup that is JavaScript: the palettes (tailwind.colors.js), as
// utilities (bg-brand-600) and as variables (--color-brand-600). The rest, the theme's tokens
// included, is in src/styles/theme.css, which loads this with @config

// primary follows the theme: its utilities read --theme-primary-<shade>, which is the shade
// itself in light mode and the next lighter one in dark mode, so text-primary-600 is the
// palette's 600 on the light page and its 500 on the dark one. The fixed --color-<name>-<shade>
// variables keep their colors in both modes, for CSS that picks its own dark shade
// (src/styles/theme.css). The brand's exact color in dark mode is brand-*, which doesn't shift
const THEMED = ['primary'];
const SHADES = Object.keys(colors.primary)
  .map(Number)
  .sort((a, b) => a - b);
const lighter = shade => SHADES.findLast(s => s <= shade - 100) ?? SHADES[0];
const themedColors = Object.fromEntries(
  THEMED.map(name => [
    name,
    Object.fromEntries(SHADES.map(shade => [shade, `var(--theme-${name}-${shade})`])),
  ])
);
const themedVariables = dark =>
  Object.fromEntries(
    THEMED.flatMap(name =>
      SHADES.map(shade => [
        `--theme-${name}-${shade}`,
        `var(--color-${name}-${dark ? lighter(shade) : shade})`,
      ])
    )
  );

/** @type {import('tailwindcss').Config} */
export default {
  theme: { extend: { colors: { ...colors, ...themedColors } } },
  plugins: [
    colorVariablesPlugin(colors),
    ({ addBase }) => {
      addBase({ ':root': themedVariables(false), '.dark': themedVariables(true) });
    },
  ],
};
