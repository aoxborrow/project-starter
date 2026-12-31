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

// Two packages, and the files and folders that are the same in both
const COPIES: [string, string, string[]][] = [
  ['web-nextjs', 'web-astro', THEME],
  [
    'web-nextjs',
    'web-astro-react',
    [
      ...THEME,
      'app/stylebook/patterns',
      'components.json',
      'components/Logo.tsx',
      'components/icons',
      'components/ui',
      'eslint',
      'hooks',
      'lib/utils.ts',
      'scripts/shadcn-style.ts',
      'scripts/ui-add.ts',
      'stylebook.test.ts',
      'vitest.setup.ts',
    ],
  ],
  [
    'web-astro',
    'web-astro-react',
    [
      'app/layouts',
      'headers.test.ts',
      'headers.ts',
      'prettier.config.mjs',
      'public',
      'scripts/built-pages.test.ts',
      'scripts/check-pages.ts',
      'scripts/lighthouse.ts',
      'scripts/page-weight.ts',
    ],
  ],
];

// The files at a path, but for the stories, which only the stylebook of web-nextjs reads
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
  // A theme starts with what the flavor imports, and is the same from its palettes down
  return file === 'app/theme.css' ? text.slice(text.indexOf('/* the palettes')) : text;
}

const different = COPIES.flatMap(([a, b, files]) =>
  [...new Set(files.flatMap(file => [...list(a, file), ...list(b, file)]))]
    .filter(file => read(a, file) !== read(b, file))
    .map(file => `${file} is not the same in packages/${a} and packages/${b}`)
);
for (const line of different) console.error(line);
process.exit(different.length > 0 ? 1 : 0);
