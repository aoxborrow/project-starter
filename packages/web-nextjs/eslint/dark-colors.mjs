// dark and light differ in shades and in nothing else (README.md, UI), so a class
// under a dark: variant may only set a color. A color is a color utility (the roots below) with
// a color for its value: a palette step, a token, an arbitrary color or a variable, each with or
// without an alpha (dark:bg-black/40). Anything else under dark: fails: a width, a size, a
// radius, a shadow size, spacing, display, a font weight, a filter, and opacity-*, which fades
// the whole element instead of setting one color's alpha. dark:same, the marker theme-colors
// reads, passes

// each color utility, with the values that make it something other than a color
const STYLES = 'solid|dashed|dotted|double|hidden|none';
const SHADOW_SIZES = /^(xs|sm|md|lg|xl|inner|none)$/;
const NOT_COLOR = {
  'bg': /^(none|auto|cover|contain|fixed|local|scroll|no-repeat|center|top|bottom|left|right|(top|bottom)-(left|right)|(left|right)-(top|bottom)|(repeat|clip|origin|blend|size|position|gradient|linear|radial|conic)(-.+)?)$/,
  'text':
    /^(x*[sl]|xxs|sm|md|base|lg)\d?$|^(left|center|right|justify|start|end|wrap|nowrap|balance|pretty|ellipsis|clip)$/,
  'border': new RegExp(`^(${STYLES}|[xytrblse]|collapse|separate|spacing(-.+)?)$`),
  'border-x': null,
  'border-y': null,
  'border-t': null,
  'border-r': null,
  'border-b': null,
  'border-l': null,
  'border-s': null,
  'border-e': null,
  'divide': new RegExp(`^(${STYLES}|[xy](-.+)?)$`),
  'ring': /^inset$/,
  'inset-ring': null,
  'ring-offset': null,
  'outline': new RegExp(`^(${STYLES}|offset(-.+)?)$`),
  'shadow': SHADOW_SIZES,
  'inset-shadow': SHADOW_SIZES,
  'drop-shadow': SHADOW_SIZES,
  'text-shadow': SHADOW_SIZES,
  'decoration': /^(solid|double|dotted|dashed|wavy|auto|from-font|slice|clone)$/,
  'fill': /^none$/,
  'stroke': /^none$/,
  'from': null,
  'via': /^none$/,
  'to': null,
  'caret': null,
  'accent': null,
  'placeholder': null,
};
// longest first, so border-t-red-400 is read as border-t with red-400
const ROOTS = Object.keys(NOT_COLOR).sort((a, b) => b.length - a.length);
// an arbitrary value with no type hint is the shadow itself for these, and a color for the rest
const SHADOWS = /shadow$/;
const COLOR_FUNCTION =
  /^(#[\da-f]{3,8}$|(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix|light-dark|--alpha)\(|(var|--theme|theme)\(--color-|(transparent|currentcolor)$)/i;
// on a color utility a bare word in brackets is a named color (red) unless it is one of these
const KEYWORD =
  /^(auto|none|cover|contain|center|top|bottom|left|right|thin|medium|thick|small|smaller|large|larger)$/;
const VARIABLE = /^(var|--theme|theme)\(|^--[\w-]+$/;
const COLOR_PROPERTY = /^(color|fill|stroke|color-scheme|[\w-]+-color)$/;
// what stands in for a ${} in a template string, whose value can't be read
const UNKNOWN = '\u0000';

// split on a separator outside [] and (), so a variant such as [&:hover] stays whole
function split(text, separator) {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '[' || char === '(') depth++;
    else if (char === ']' || char === ')') depth--;
    else if (char === separator && depth === 0) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts;
}

// an arbitrary value: [#171717], [red], [color:var(--edge)], (--edge), (color:--edge)
function isArbitraryColor(inner, root) {
  const hint = /^([a-z-]+):(.*)$/.exec(inner);
  if (hint) return hint[1] === 'color';
  if (COLOR_FUNCTION.test(inner)) return true;
  if (/^[a-z]+$/i.test(inner)) return !KEYWORD.test(inner);
  return VARIABLE.test(inner) && !SHADOWS.test(root);
}

function isColor(utility) {
  if (utility === 'same') return true;
  // an arbitrary property: [color:red], [--edge:#171717]
  if (utility.startsWith('[')) {
    const property = /^\[([\w-]+):(.+)\]$/.exec(utility);
    if (!property) return false;
    const [, name, value] = property;
    // a custom property has no type, so only a value that is plainly a color passes, and a
    // bare word is not: [--edge:dashed] would pass with it
    return name.startsWith('--') ? COLOR_FUNCTION.test(value) : COLOR_PROPERTY.test(name);
  }
  const root = ROOTS.find(name => utility.startsWith(`${name}-`));
  if (!root) return false;
  // the alpha after a slash is part of the color
  const [value] = split(utility.slice(root.length + 1), '/');
  if (value.startsWith('[') || value.startsWith('('))
    return isArbitraryColor(value.slice(1, -1), root);
  // a number is a width, a size or a gradient position
  return !/^\d|^px$/.test(value) && !NOT_COLOR[root]?.test(value);
}

// dark:, not-dark: and the arbitrary forms that name the .dark class
const isThemeVariant = variant => /^(not-)?dark$/.test(variant) || variant.includes('.dark');

function check(context, node, text) {
  if (!text.includes('dark')) return;
  for (const name of text.split(/\s+/)) {
    const variants = split(name, ':');
    const utility = variants.pop().replace(/^!|!$/g, '');
    // a class whose utility is a ${} can't be read, and "dark:" alone is prose
    if (!variants.some(isThemeVariant) || !utility || utility.startsWith(UNKNOWN)) continue;
    if (!isColor(utility))
      context.report({
        node,
        messageId: 'structure',
        data: { name: name.replaceAll(UNKNOWN, '${}') },
      });
  }
}

export default {
  rules: {
    'dark-colors': {
      meta: {
        type: 'problem',
        messages: {
          structure:
            'A dark: class may only set a color: dark and light differ in shades, never in structure (README.md, UI). Make it the same in both themes, or give the color a token. ({{name}})',
        },
        schema: [],
      },
      create(context) {
        return {
          Literal(node) {
            if (typeof node.value === 'string') check(context, node, node.value);
          },
          TemplateLiteral(node) {
            check(context, node, node.quasis.map(q => q.value.cooked ?? '').join(UNKNOWN));
          },
        };
      },
    },
  },
};
