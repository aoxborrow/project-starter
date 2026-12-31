import twColors from 'tailwindcss/colors';
import { expandPalette } from './tailwind.utils.js';

// a palette of the site's own, a muted blue. One like it needs 50, 950 and only the stops you care
// about in between: the rest are filled in (tailwind.utils.js)
const denim = {
  50: '#f2f8fc',
  100: '#e4eff8',
  200: '#c7e1f2',
  300: '#9bcdeb',
  400: '#6ab3e1',
  500: '#529cd4',
  600: '#3c7eb7',
  650: '#3470a5',
  700: '#2e6698',
  800: '#28557d',
  900: '#264765',
  950: '#192d41',
};

// the brand's color. It can be one of Tailwind's palettes instead: twColors.blue
const brand = denim;

// the site's palettes: Tailwind's own, denim, and the names the theme goes by. Every one has the
// same nineteen stops, 50 to 950 by fifties
const colors = {
  ...twColors,
  denim,
  brand,
  // primary: the brand's color under the name shadcn uses, for the logo, icons and filled buttons.
  // It follows the theme, and brand doesn't (tailwind.config.js)
  primary: brand,
  // gray: the site-wide gray. Changing this one line retints the whole site
  gray: twColors.neutral,
};

export default Object.fromEntries(
  Object.entries(colors).map(([name, palette]) => [name, expandPalette(palette)])
);
