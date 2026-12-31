// the site style for shadcn components (README.md, UI components): rebuilds
// src/components/ui/<name>.tsx from the stock copy in src/components/ui/.upstream/<name>.tsx, applying
// the rewrites below, then eslint --fix and Prettier in the order `yarn lint:fix` runs them
//
//   yarn workspace @new-project/web-astro-react ui:style           rebuild every component
//   yarn workspace @new-project/web-astro-react ui:style card      rebuild one (or several)
//   yarn workspace @new-project/web-astro-react ui:style --check   fail if a rebuild would change a file
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';
import prettier from 'prettier';

const WEB_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const UI_DIR = path.join(WEB_DIR, 'src/components/ui');
export const UPSTREAM_DIR = path.join(UI_DIR, '.upstream');
// name -> where each stock copy came from (the registry serves no item versions, so the CLI
// version and the date stand in for one)
export const VERSIONS_FILE = path.join(UPSTREAM_DIR, 'versions.json');

// a class rewrite: in each class string of the components it targets, when every `from` class
// of a pair is present they're removed and the `to` classes go where the first one was. With
// `anyVariant` the pair matches under any variant prefix (`focus-visible:`, `aria-invalid:`),
// as long as all its classes share it, and the prefix carries over to `to`
interface ClassRule {
  name: string;
  components: string[] | '*';
  replace: [from: string, to: string][];
  anyVariant?: boolean;
}

// a source rewrite: a find and replace on the whole file (a literal string, or a global regex
// whose replaceWith may use its groups), for what isn't a class (an import) and for a
// component's hand edits
interface SourceRule {
  name: string;
  components: string[] | '*';
  find: string | RegExp;
  replaceWith: string;
}

type Rule = ClassRule | SourceRule;

// in order: each rule sees the output of the ones before it. The components are stock but for
// the fixes below. A change to one goes here as a rule, such as
//
//   { name: 'card-flat', components: ['card'], replace: [['shadow-xs', '']] },
//   { name: 'tooltip-offset', components: ['tooltip'], find: 'sideOffset = 4,', replaceWith: 'sideOffset = 8,' },
export const RULES: Rule[] = [
  // the day button makes a ref to take focus when the keyboard moves to its day, and never
  // gives it to the button, so focus stayed where it was
  {
    name: 'calendar-day-focus',
    components: ['calendar'],
    find: '    <Button\n      variant="ghost"\n      size="icon"\n      data-day=',
    replaceWith:
      '    <Button\n      ref={ref}\n      variant="ghost"\n      size="icon"\n      data-day=',
  },
  // the wrappers take orientation for their own classes and keep it from the primitive, so a
  // vertical one still moved between its items with the left and right arrows
  {
    name: 'orientation-forwarded',
    components: ['tabs', 'toggle-group'],
    find: '      data-orientation={orientation}\n',
    replaceWith: '      data-orientation={orientation}\n      orientation={orientation}\n',
  },
  // a thumb for each value: a single value that is not in an array drew two, for min and max
  {
    name: 'slider-single-value',
    components: ['slider'],
    find: '  const _values = Array.isArray(value)\n    ? value\n    : Array.isArray(defaultValue)\n      ? defaultValue\n      : [min, max]\n',
    replaceWith: '  const _values = [value ?? defaultValue ?? [min, max]].flat()\n',
  },
  // with onOpenChange and no open prop the sidebar keeps its own state, which the callback
  // replaced: it was told of a change and the sidebar never moved
  {
    name: 'sidebar-uncontrolled-with-callback',
    components: ['sidebar'],
    find: '      if (setOpenProp) {\n        setOpenProp(openState)\n      } else {\n        _setOpen(openState)\n      }\n',
    replaceWith: '      setOpenProp?.(openState)\n      _setOpen(openState)\n',
  },
  // every component joins its classes with the site's cn (src/lib/utils.ts), and not the bare
  // package's, so how classes merge is set in one place. Either quote, in case a stock copy was
  // ever reformatted
  {
    name: 'site-cn',
    components: '*',
    find: /from (["'])cn\1/g,
    replaceWith: 'from $1@/lib/utils$1',
  },
];

function targets(rule: Rule, name: string): boolean {
  return rule.components === '*' || rule.components.includes(name);
}

// splits `focus-visible:ring-3` into its variant prefix and utility, ignoring colons inside
// brackets and parentheses (`[--card-spacing:--spacing(6)]`, `[&_svg:not(...)]:size-4`)
function splitVariant(cls: string): [prefix: string, utility: string] {
  let depth = 0;
  for (let i = cls.length - 1; i >= 0; i--) {
    const c = cls[i];
    if (c === ']' || c === ')') depth++;
    else if (c === '[' || c === '(') depth--;
    else if (c === ':' && depth === 0) return [cls.slice(0, i + 1), cls.slice(i + 1)];
  }
  return ['', cls];
}

// applies one pair to a class list, returning the new list or null when it doesn't match
function applyPair(
  classes: string[],
  from: string[],
  to: string[],
  anyVariant: boolean
): string[] | null {
  const prefixes = anyVariant ? [...new Set(classes.map(c => splitVariant(c)[0]))] : [''];
  let out = classes;
  let matched = false;
  for (const prefix of prefixes) {
    const wanted = from.map(c => prefix + c);
    if (!wanted.every(c => out.includes(c))) continue;
    const at = out.indexOf(wanted[0]);
    const kept = out.filter(c => !wanted.includes(c));
    const insertAt = out.slice(0, at).filter(c => !wanted.includes(c)).length;
    out = [...kept.slice(0, insertAt), ...to.map(c => prefix + c), ...kept.slice(insertAt)];
    matched = true;
  }
  return matched ? out : null;
}

// a string literal or a template literal, in the stock (double-quoted) source or the site's
// (single-quoted) one. A template is matched whole, substitutions included, so the scan stays in
// step after it; only one with no substitutions is rewritten
const STRING_LITERAL =
  /"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\$]|\\.|\$(?!\{)|\$\{[^}]*\})*`/g;

// `onPair` is told the index of each pair that matches
function applyClassRule(
  source: string,
  rule: ClassRule,
  onPair?: (index: number) => void
): [string, boolean] {
  let matched = false;
  const pairs = rule.replace.map(([from, to]) => [
    from.split(' ').filter(Boolean),
    to.split(' ').filter(Boolean),
  ]);
  const out = source.replace(STRING_LITERAL, literal => {
    if (literal.includes('${')) return literal;
    const quote = literal[0];
    const body = literal.slice(1, -1);
    let classes = body.split(/\s+/).filter(Boolean);
    let changed = false;
    pairs.forEach(([from, to], index) => {
      const next = applyPair(classes, from, to, rule.anyVariant ?? false);
      if (next) {
        classes = next;
        changed = true;
        onPair?.(index);
      }
    });
    if (!changed) return literal;
    matched = true;
    return quote + classes.join(' ') + quote;
  });
  return [out, matched];
}

// the rewrites alone, before the fixers; `unmatched` lists the rules that target this component
// by name and matched nothing in it (a rule for every component isn't expected to match each).
// `seen` collects every class pair that matched, as its rule's name and the pair's index
export function applyRules(
  name: string,
  source: string,
  seen?: Set<string>
): { source: string; unmatched: string[] } {
  const unmatched: string[] = [];
  let out = source;
  for (const rule of RULES) {
    if (!targets(rule, name)) continue;
    let matched: boolean;
    if ('find' in rule) {
      const { find, replaceWith } = rule;
      matched = typeof find === 'string' ? out.includes(find) : new RegExp(find.source).test(out);
      out =
        typeof find === 'string'
          ? out.split(find).join(replaceWith)
          : out.replace(find, replaceWith);
    } else {
      [out, matched] = applyClassRule(out, rule, index =>
        seen?.add(`${rule.name}#${String(index)}`)
      );
    }
    if (!matched && rule.components !== '*') unmatched.push(rule.name);
  }
  return { source: out, unmatched };
}

// the class pairs that match in no component at all, each as its rule's name and what it looks
// for. A rule with several pairs counts as matched when one of them is, so a pair written for a
// class string the stock copy doesn't have (its classes as Prettier later sorts them, say) would
// otherwise do nothing and say nothing
export function deadPairs(): string[] {
  const seen = new Set<string>();
  for (const name of listStock())
    applyRules(name, fs.readFileSync(upstreamPath(name), 'utf8'), seen);
  return RULES.flatMap(rule =>
    'find' in rule
      ? []
      : rule.replace.flatMap(([from], index) =>
          seen.has(`${rule.name}#${String(index)}`) ? [] : [`${rule.name}: ${from}`]
        )
  );
}

let eslint: ESLint | undefined;

// eslint --fix then Prettier with the repo's config, as `yarn lint:fix` runs them, repeated until
// the output settles, so it lints clean. typescript-eslint switches to single-run mode when CI is
// set and then parses the file on disk rather than the text given here, so the fixes land at the
// wrong offsets; the rebuild turns that inference off
async function fix(source: string, filePath: string): Promise<string> {
  eslint ??= new ESLint({
    cwd: WEB_DIR,
    fix: true,
    overrideConfig: {
      languageOptions: { parserOptions: { disallowAutomaticSingleRunInference: true } },
    },
  });
  const config = await prettier.resolveConfig(filePath);
  // Prettier can move a class string that ESLint just wrapped (a re-indented object key), so
  // run the pair again until the output settles, as running `yarn lint:fix` twice would
  let current = source;
  for (let pass = 0; pass < MAX_FIX_PASSES; pass++) {
    const [result] = await eslint.lintText(current, { filePath });
    const next = await prettier.format(result?.output ?? current, {
      ...config,
      filepath: filePath,
    });
    if (next === current) return next;
    current = next;
  }
  throw new Error(`${path.basename(filePath)}: eslint --fix and Prettier didn't settle`);
}

// a pass is ESLint's fixes then Prettier; two settle every component so far
const MAX_FIX_PASSES = 5;

export function outputPath(name: string): string {
  return path.join(UI_DIR, `${name}.tsx`);
}

export function upstreamPath(name: string): string {
  return path.join(UPSTREAM_DIR, `${name}.tsx`);
}

// the components with a stock copy
export function listStock(): string[] {
  if (!fs.existsSync(UPSTREAM_DIR)) return [];
  return fs
    .readdirSync(UPSTREAM_DIR)
    .filter(f => f.endsWith('.tsx'))
    .map(f => f.slice(0, -'.tsx'.length))
    .sort();
}

// the site's own components in src/components/ui/, written by hand and not built from a stock copy
// there is none today: ui:add refuses one named here, and the style check skips it
export const SITE_COMPONENTS: string[] = [];

// the components in src/components/ui/ the CLI added, by their output files. A component's stories
// (button.stories.tsx) sit beside it and are written by hand
export function listOutputs(): string[] {
  return fs
    .readdirSync(UI_DIR)
    .filter(f => f.endsWith('.tsx') && !f.endsWith('.test.tsx') && !f.endsWith('.stories.tsx'))
    .filter(f => !SITE_COMPONENTS.includes(f.slice(0, -'.tsx'.length)))
    .map(f => f.slice(0, -'.tsx'.length))
    .sort();
}

// builds a component in the site style from its stock copy, without writing it
export async function buildComponent(
  name: string
): Promise<{ output: string; unmatched: string[] }> {
  const stock = fs.readFileSync(upstreamPath(name), 'utf8');
  const { source, unmatched } = applyRules(name, stock);
  return { output: await fix(source, outputPath(name)), unmatched };
}

// rebuilds and writes components (all of them when none are named), reporting rules that
// matched nothing; returns the names whose output changed
export async function styleComponents(
  names: string[] = listStock(),
  { check = false }: { check?: boolean } = {}
): Promise<{ changed: string[]; unmatched: Record<string, string[]> }> {
  const changed: string[] = [];
  const unmatched: Record<string, string[]> = {};
  for (const name of names) {
    if (!fs.existsSync(upstreamPath(name))) {
      throw new Error(
        `no stock copy for ${name}: expected ${path.relative(WEB_DIR, upstreamPath(name))}`
      );
    }
    const built = await buildComponent(name);
    if (built.unmatched.length) unmatched[name] = built.unmatched;
    const target = outputPath(name);
    const current = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : null;
    if (current === built.output) continue;
    changed.push(name);
    if (!check) fs.writeFileSync(target, built.output);
  }
  return { changed, unmatched };
}

export function reportUnmatched(unmatched: Record<string, string[]>): void {
  for (const [name, rules] of Object.entries(unmatched)) {
    console.warn(`  ${name}: rule(s) matched nothing: ${rules.join(', ')}`);
  }
}

async function main() {
  const args = process.argv.slice(2);
  const check = args.includes('--check');
  const names = args.filter(a => !a.startsWith('--'));
  const { changed, unmatched } = await styleComponents(names.length ? names : undefined, { check });
  reportUnmatched(unmatched);
  if (check) {
    if (changed.length) {
      console.error(`out of date with the style: ${changed.join(', ')}`);
      process.exit(1);
    }
    console.log('every component matches its stock copy and the style');
    return;
  }
  console.log(changed.length ? `rebuilt: ${changed.join(', ')}` : 'nothing to rebuild');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
