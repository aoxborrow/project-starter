import { formatHex, interpolate, oklch } from 'culori';

// every stop a palette has once expanded: Tailwind's eleven and the one halfway between each pair
const STOPS = [
  50, 100, 150, 200, 250, 300, 350, 400, 450, 500, 550, 600, 650, 700, 750, 800, 850, 900, 950,
];

// fills in the stops a palette leaves out, each mixed in OKLCH from the stops on either side of
// it, so a step in between looks like one. A stop the palette gives is kept as written, and a
// single color (black, transparent) is returned as it is
export function expandPalette(palette) {
  if (typeof palette !== 'object' || palette === null) return palette;
  const given = Object.keys(palette)
    .map(Number)
    .sort((a, b) => a - b);
  const result = { ...palette };
  for (const stop of STOPS) {
    if (result[stop]) continue;
    const lower = given.findLast(s => s < stop);
    const upper = given.find(s => s > stop);
    if (lower === undefined || upper === undefined) continue;
    const mix = interpolate([oklch(palette[lower]), oklch(palette[upper])], 'oklch');
    result[stop] = formatHex(mix((stop - lower) / (upper - lower)));
  }
  return result;
}

// a Tailwind plugin that writes every color of the config as a variable on :root
// (--color-brand-600), which Tailwind doesn't do for the colors of a JS config. The theme's
// tokens in src/styles/theme.css name them
export function colorVariablesPlugin(colors) {
  return ({ addBase }) => {
    const variables = {};
    for (const [name, palette] of Object.entries(colors)) {
      if (typeof palette === 'string') variables[`--color-${name}`] = palette;
      else if (typeof palette === 'object' && palette !== null) {
        for (const [shade, value] of Object.entries(palette)) {
          variables[`--color-${name}-${shade}`] = value;
        }
      }
    }
    addBase({ ':root': variables });
  };
}
