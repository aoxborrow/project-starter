import twColors from 'tailwindcss/colors';
import { expandPalette } from './tailwind.utils.js';

// the brand's color: one of Tailwind's palettes, or stops of your own from 50 to 950
const brand = twColors.blue;

// the site's palettes: Tailwind's own, and the names the theme goes by. A palette needs only the
// stops it wants to set by hand, 50 and 950 among them: the rest are filled in between them
// (tailwind.utils.js), so every one has the same nineteen, 50 to 950 by fifties
const colors = {
  ...twColors,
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
