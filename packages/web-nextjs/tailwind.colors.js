import twColors from 'tailwindcss/colors';
import { expandPalette } from './tailwind.utils.js';

// the site's palettes: Tailwind's own, and below them the ones only this site has. Each is a
// family of stops from 50 to 950. A family needs only the stops it wants to set by hand: the
// rest are filled in between them (tailwind.utils.js), so every family has the same nineteen,
// 50 to 950 by fifties
const custom = {
  // the brand's coral
  fire: {
    50: '#fef8f6',
    100: '#ffe6e1',
    200: '#ffcfc5',
    300: '#fcb0a1',
    400: '#f67b65',
    500: '#ec5f46',
    600: '#dd472c',
    700: '#b73321',
    800: '#96281a',
    900: '#7a2114',
    950: '#4b1008',
  },
  // the links' blue, a muted one made from one color, 650, with every stop as light as
  // Tailwind's sky and blue are there for that hue
  denim: {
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
  },
};

// names the theme goes by, each another palette under a second name
const aliases = {
  // gray: the site-wide gray, Tailwind's stone. 925 is a recessed step halfway between 900 and
  // 950. Changing this one line retints the whole site
  gray: { ...twColors.stone, 925: '#151211' },
  // primary: the brand's coral, for the logo, icons and filled buttons
  primary: custom.fire,
};

const colors = {
  ...twColors,
  ...custom,
  ...aliases,
};

export default Object.fromEntries(
  Object.entries(colors).map(([name, palette]) => [name, expandPalette(palette)])
);
