// Fails when a file that the flavors share as copies differs between them. Only the starter has it:
//
//   node .github/check-copies.ts
import fs from 'node:fs';
import path from 'node:path';

const packages = path.join(import.meta.dirname, '../packages');

// Each copy matches the file at the same path in web-nextjs
const COPIES: Record<string, string[]> = {
  'web-astro': [
    'app/theme.css',
    'indexing.ts',
    'tailwind.colors.js',
    'tailwind.config.js',
    'tailwind.utils.js',
  ],
};

function read(web: string, file: string) {
  const text = fs.readFileSync(path.join(packages, web, file), 'utf8');
  // A theme starts with what the flavor imports, and is the same from its palettes down
  return file === 'app/theme.css' ? text.slice(text.indexOf('/* the palettes')) : text;
}

const different = Object.entries(COPIES).flatMap(([web, files]) =>
  files
    .filter(file => read(web, file) !== read('web-nextjs', file))
    .map(file => `packages/${web}/${file} differs from the one in packages/web-nextjs`)
);
for (const line of different) console.error(line);
process.exit(different.length > 0 ? 1 : 0);
