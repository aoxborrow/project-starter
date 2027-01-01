// adds bejamas/ui components (README.md, UI components), writes the examples in their comments to
// files, and formats the components:
//
//   yarn workspace @new-project/web-astro-bejamas ui:add command              add a component
//   yarn workspace @new-project/web-astro-bejamas ui:add command --overwrite  replace it with the latest
//
// A file already here is never changed without --overwrite and its component's name, even when a
// component being added depends on it. That covers the theme, which the bejamas CLI adds lines to
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const BEJAMAS = 'bejamas@0.6.2';
const WEB_DIR = path.resolve(import.meta.dirname, '..');
const SRC = path.join(WEB_DIR, 'src');
const UI = path.join(SRC, 'components/ui');
const EXAMPLES = path.join(SRC, 'components/examples');
const PACKAGE_JSON = path.join(WEB_DIR, 'package.json');
// what the CLI installs for its own cn(). The site has one (src/lib/utils.ts)
const UNUSED = ['clsx', 'tailwind-merge'];

const yarn = (...args: string[]) =>
  execFileSync('yarn', args, { cwd: WEB_DIR, stdio: ['ignore', 'inherit', 'inherit'] });

const args = process.argv.slice(2);
const overwrite = args.includes('--overwrite');
const names = args.filter(arg => !arg.startsWith('-'));
if (names.length === 0) {
  console.error('usage: ui:add <component...> [--overwrite]');
  process.exit(1);
}

const read = () =>
  new Map(
    readdirSync(SRC, { recursive: true, withFileTypes: true })
      .filter(entry => entry.isFile())
      .map(entry => path.join(entry.parentPath, entry.name))
      .map(file => [file, readFileSync(file)])
  );
const readDependencies = () =>
  JSON.parse(readFileSync(PACKAGE_JSON, 'utf8')) as { dependencies: Record<string, string> };

const before = read();
const dependenciesBefore = readDependencies().dependencies;
const mayChange = (file: string) =>
  !before.has(file) ||
  (overwrite &&
    names.some(
      name =>
        [UI, EXAMPLES].includes(path.dirname(path.dirname(file))) &&
        path.basename(path.dirname(file)) === name
    ));

// ctrl-c stops the CLI, which makes the call below throw. Without a handler it would stop this
// script too, before the files are put back. It runs with node, since tsx kills a script that is slow
// to answer ctrl-c
process.on('SIGINT', () => {});
try {
  yarn('dlx', '-q', BEJAMAS, 'add', ...names, '--yes', ...(overwrite ? ['--overwrite'] : []));
} finally {
  for (const [file, content] of before) {
    if (!mayChange(file)) writeFileSync(file, content);
  }
  const packageJson = readDependencies();
  for (const name of UNUSED) {
    if (!dependenciesBefore[name]) delete packageJson.dependencies[name];
  }
  writeFileSync(PACKAGE_JSON, `${JSON.stringify(packageJson, null, 2)}\n`);
  yarn('install');
}

const written = [...read()]
  .filter(([file, content]) => !before.get(file)?.equals(content))
  .map(([file]) => file);
for (const file of written) {
  const text = readFileSync(file, 'utf8');
  writeFileSync(file, text.replaceAll(/(from ["'])\.\.\//g, '$1@/components/ui/'));
}

// the folder of every component part that is installed: DialogTitle is in dialog
const folders = new Map(
  readdirSync(UI, { recursive: true, encoding: 'utf8' })
    .filter(file => file.endsWith('.astro'))
    .map(file => [path.basename(file, '.astro'), path.dirname(file)])
);
const kebab = (text: string) =>
  text
    .replaceAll(/([a-z])(?=[A-Z\d])|(\d)(?=[A-Z])/g, '$&-')
    .toLowerCase()
    .replaceAll(/[^a-z\d]+/g, '-');

// the examples in the comment at the top of a component: the one under @preview, and each ### under
// @examples. One whose code is fenced is there to read, not to run
function readExamples(source: string): [name: string, markup: string][] {
  const comment = /\/\*\*(.*?)\*\//s.exec(source)?.[1]?.replaceAll(/^ \* ?/gm, '') ?? '';
  const section = (tag: string) =>
    new RegExp(`^@${tag}\\b(.*?)(?=^@[a-z]|$(?![^]))`, 'ms').exec(comment)?.[1] ?? '';
  return [`demo\n${section('preview')}`, ...section('examples').split(/^### /m).slice(1)]
    .filter(example => !example.includes('```'))
    .map(example => {
      const [title = '', ...lines] = example.split('\n');
      // a line of prose can come first
      const start = lines.findIndex(line => line.trimStart().startsWith('<'));
      return [kebab(title.trim()), start < 0 ? '' : lines.slice(start).join('\n').trim()];
    });
}

// an example as a file: its markup, and the imports the comment leaves out
function toFile(markup: string) {
  // each story is a page of its own, and a toast needs its <Toast />
  const toast = markup.includes('"toast-trigger"') && !markup.includes('<Toast ');
  const body = `${toast ? '<Toast />\n' : ''}${markup}`
    // the images are on bejamas's own site
    .replaceAll('src="/', 'src="https://ui.bejamas.com/')
    // the icon component of its docs isn't installed
    .replaceAll(
      /<SemanticIcon name="(\w)(\w*)"/g,
      (_, first: string, rest: string) => `<${first.toUpperCase()}${rest}Icon`
    );
  const tags = [...new Set([...body.matchAll(/<([A-Z]\w*)/g)].map(match => match[1] ?? ''))].sort();
  const parts = Map.groupBy(tags, tag => folders.get(tag));
  const imports = [...parts].map(
    ([folder, used]) =>
      `import { ${used.join(', ')} } from '${folder ? `@/components/ui/${folder}` : '@lucide/astro'}';`
  );
  return `---\n${imports.sort().join('\n')}\n---\n\n${body}\n`;
}

const components = written.filter(file => file.startsWith(UI));
for (const file of components.filter(file => file.endsWith('.astro'))) {
  const folder = path.join(EXAMPLES, path.basename(path.dirname(file)));
  for (const [name, markup] of readExamples(readFileSync(file, 'utf8'))) {
    const example = path.join(folder, `${kebab(path.basename(file, '.astro'))}-${name}.astro`);
    if (!markup || (existsSync(example) && !mayChange(example))) continue;
    mkdirSync(folder, { recursive: true });
    writeFileSync(example, toFile(markup));
  }
}

const format = written.filter(file => !file.startsWith(EXAMPLES));
if (format.length > 0) {
  yarn('run', '-T', 'eslint', '--fix', ...format);
  yarn('run', '-T', 'prettier', '--write', '--log-level', 'warn', ...format);
}
