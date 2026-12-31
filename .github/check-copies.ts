// Fails when a file that the flavors share as a copy differs between them. Only the starter has it:
//
//   node .github/check-copies.ts
import fs from 'node:fs';
import path from 'node:path';

const packages = path.join(import.meta.dirname, '../packages');

// The files of web-nextjs that are the same in each Astro flavor
const COPIES: Record<string, string[]> = {
  'web-astro': [
    'app/theme.css',
    'indexing.ts',
    'tailwind.colors.js',
    'tailwind.config.js',
    'tailwind.utils.js',
  ],
};

// Where a path of web-nextjs is in an Astro flavor, in the name of a copy and in its text
const inAstro = (text: string) =>
  text.replaceAll('app/theme.css', 'src/styles/theme.css').replace(/^indexing/, 'src/indexing');

function read(web: string, file: string) {
  const text = fs.readFileSync(path.join(packages, web, file), 'utf8');
  // A theme starts with its imports, which differ, and is the same from its dark variant down
  return file.endsWith('theme.css') ? text.slice(text.indexOf('/* dark:')) : text;
}

const different = Object.entries(COPIES).flatMap(([web, files]) =>
  files
    .filter(file => read(web, inAstro(file)) !== inAstro(read('web-nextjs', file)))
    .map(file => `packages/${web}/${inAstro(file)} differs from ${file} in packages/web-nextjs`)
);
for (const line of different) console.error(line);
process.exit(different.length > 0 ? 1 : 0);
