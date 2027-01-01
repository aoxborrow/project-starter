// raw gray and white color classes stay the same in both themes, so on a themed surface they
// read wrong in dark mode (README.md, UI). A class passes when its class string also has a
// dark: class for the same utility, or holds dark:same, the marker for a color meant to stay as
// it is in dark mode (a code panel). text-white is allowed: it sits on colored fills that read
// the same in both themes

const RAW =
  /^(bg|text|border(?:-[xytrbl])?|divide|ring|ring-offset|outline|fill|stroke|from|via|to|placeholder|caret)-(gray-\d+|white)(?:\/[\w.[\]%]+)?$/;
// a dark: partner has to set a color: a palette shade, white/black/transparent or a theme token
const COLOR =
  '(?!offset-)(?:[a-z]{2,}-\\d+|white|black|transparent|current|ui-|background|foreground|card|popover|muted|border|input)';
const CLASS_FUNCTIONS = new Set(['cn', 'clsx', 'cva', 'twMerge']);

// a class list is a class attribute (class, className, iconClassName and the like) or an
// argument of cn/clsx/cva/twMerge (cva's variant objects included), without crossing into a
// nested function
function inClassContext(node) {
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (parent.type === 'JSXAttribute') return /^class$|className$/i.test(parent.name.name);
    if (parent.type === 'CallExpression') return CLASS_FUNCTIONS.has(parent.callee.name);
    if (parent.type.includes('Function') || parent.type === 'JSXElement') return false;
  }
  return false;
}

function check(context, node, text) {
  if (!/gray-|white/.test(text) || !inClassContext(node)) return;
  for (const name of text.split(/\s+/)) {
    const variants = name.split(':');
    const last = variants.pop().replace(/^!/, '');
    if (text.includes('dark:same')) continue;
    const match = RAW.exec(last);
    if (!match || variants.includes('dark')) continue;
    const [, utility, color] = match;
    if (utility === 'text' && color === 'white') continue;
    // a dark: color for the same utility, where a plain border color also covers each side
    const partner = utility.startsWith('border-') ? `(?:${utility}|border)` : utility;
    if (new RegExp(`(^|\\s)(\\S+:)?dark:(\\S+:)?${partner}-${COLOR}`).test(text)) continue;
    context.report({ node, messageId: 'raw', data: { name } });
  }
}

export default {
  rules: {
    'theme-colors': {
      meta: {
        type: 'problem',
        messages: {
          raw: "Raw gray/white won't follow the theme. Use a theme token (background, card, popover, muted, border, muted-foreground) or a ui-* one, add a dark: partner, or add dark:same if it should stay as it is in dark mode. ({{name}})",
        },
        schema: [],
      },
      create(context) {
        return {
          Literal(node) {
            if (typeof node.value === 'string') check(context, node, node.value);
          },
          TemplateLiteral(node) {
            check(context, node, node.quasis.map(q => q.value.cooked ?? '').join(' '));
          },
        };
      },
    },
  },
};
