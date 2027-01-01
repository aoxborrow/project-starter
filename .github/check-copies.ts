// Fails when files that the flavors share as copies differ between them. Only the starter has it:
//
//   node .github/check-copies.ts
import fs from 'node:fs';
import path from 'node:path';

const packages = path.join(import.meta.dirname, '../packages');

const THEME = [
  'app/theme.css',
  'indexing.ts',
  'tailwind.colors.js',
  'tailwind.config.js',
  'tailwind.utils.js',
];

// The files and folders that two packages have as copies, by their path in the first
const COPIES: [from: string, to: string, files: string[]][] = [
  ['web-nextjs', 'web-astro', THEME],
  ['web-nextjs', 'web-astro-bejamas', THEME],
  [
    'web-nextjs',
    'web-astro-react',
    [
      ...THEME,
      'app/stylebook/patterns',
      'components.json',
      'components/Logo.stories.tsx',
      'components/Logo.tsx',
      'components/icons',
      'components/ui',
      'eslint',
      'hooks/use-mobile.ts',
      'lib/utils.ts',
      'scripts/shadcn-style.test.ts',
      'scripts/shadcn-style.ts',
      'scripts/ui-add.ts',
      'stylebook.test.ts',
      'vitest.setup.ts',
    ],
  ],
  [
    'web-astro',
    'web-astro-bejamas',
    [
      'astro.config.ts',
      'eslint',
      'headers.test.ts',
      'headers.ts',
      'prettier.config.mjs',
      'public',
      'scripts/built-pages.test.ts',
      'scripts/lighthouse.ts',
      'scripts/page-weight.ts',
      'src/components/ApiStatus.astro',
      'src/components/Logo.astro',
      'src/components/Logo.stories.ts',
      'src/env.d.ts',
      'src/layouts',
      'src/lib/utils.ts',
      'src/pages',
      'src/speed-limits.ts',
      'src/styles/globals.css',
      'src/stylebook',
      'stylebook.config.ts',
      'stylebook.test.ts',
      'tsconfig.json',
    ],
  ],
  [
    'web-astro',
    'web-astro-react',
    [
      'eslint',
      'headers.test.ts',
      'headers.ts',
      'prettier.config.mjs',
      'public',
      'scripts/built-pages.test.ts',
      'scripts/check-pages.ts',
      'scripts/lighthouse.ts',
      'scripts/page-weight.ts',
      'src/env.d.ts',
      'src/layouts',
      'src/lib/utils.ts',
      'stylebook.test.ts',
    ],
  ],
];

// Where a path of web-nextjs is in an Astro flavor, in the name of a copy and in its text. An
// import (@/components) stays: the alias points at src there
const inAstro = (text: string) =>
  text
    .replaceAll('app/theme.css', 'src/styles/theme.css')
    .replaceAll('@/app/stylebook', '@/stylebook')
    .replaceAll('app/stylebook', 'src/stylebook')
    .replaceAll('app/icon.svg', 'public/icon.svg')
    .replace(/^indexing/, 'src/indexing')
    .replace(/(?<![\w@/.])(components|hooks|lib)(\\?\/)/g, 'src$2$1$2');

// The files at a path, but for the stock stories, which only web-nextjs has as files
function list(web: string, file: string): string[] {
  const full = path.join(packages, web, file);
  if (!fs.statSync(full, { throwIfNoEntry: false })?.isDirectory()) return [file];
  return fs
    .readdirSync(full)
    .filter(name => !name.endsWith('.stories.tsx'))
    .flatMap(name => list(web, path.join(file, name)));
}

function read(web: string, file: string) {
  const full = path.join(packages, web, file);
  if (!fs.existsSync(full)) return undefined;
  const text = fs.readFileSync(full, 'utf8').replaceAll(`@new-project/${web}`, '');
  // A theme starts with its imports, which differ, and is the same from its dark variant down
  return file.endsWith('theme.css') ? text.slice(text.indexOf('/* dark:')) : text;
}

const different = COPIES.flatMap(([from, to, files]) => {
  const moved = from === 'web-nextjs' ? inAstro : (text: string) => text;
  const originals = new Map(
    files.flatMap(file => list(from, file)).map(file => [moved(file), read(from, file)])
  );
  const copies = files.flatMap(file => list(to, moved(file)));
  // A longer path can move a line break
  const flat = (text?: string) => text?.replace(/\s+/g, '');
  return [...new Set([...originals.keys(), ...copies])]
    .filter(file => flat(moved(originals.get(file) ?? '')) !== flat(read(to, file)))
    .map(file => `packages/${to}/${file} is not the same as its original in packages/${from}`);
});
for (const line of different) console.error(line);
process.exit(different.length > 0 ? 1 : 0);
