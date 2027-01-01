// adds fulldev/ui components and their examples (README.md, UI components), then formats them:
//
//   yarn workspace @new-project/web-astro ui:add carousel              add a component
//   yarn workspace @new-project/web-astro ui:add carousel --overwrite  replace it with the latest
//
// A file already here is never changed without --overwrite and its component's name, even when a
// component being added depends on it. The shadcn CLI asks about each one instead, and stops where
// nobody can answer
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const SHADCN = 'shadcn@4.24.1';
const WEB_DIR = path.resolve(import.meta.dirname, '..');
const SRC = path.join(WEB_DIR, 'src');

const yarn = (...args: string[]) =>
  execFileSync('yarn', args, { cwd: WEB_DIR, stdio: ['ignore', 'inherit', 'inherit'] });

const args = process.argv.slice(2);
const overwrite = args.includes('--overwrite');
const names = args.filter(arg => !arg.startsWith('-'));
if (names.length === 0) {
  console.error('usage: ui:add <component...> [--overwrite]');
  process.exit(1);
}

const before = new Map(
  readdirSync(SRC, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => path.join(entry.parentPath, entry.name))
    .map(file => [file, readFileSync(file)])
);
const isNamed = (file: string) =>
  names.some(name =>
    ['ui', 'examples'].some(folder =>
      file.startsWith(path.join(SRC, 'components', folder, name, '/'))
    )
  );

try {
  const items = names.flatMap(name => [`@fulldev/${name}`, `@fulldev/${name}-examples`]);
  yarn('dlx', '-q', SHADCN, 'add', ...items, '--yes', '--overwrite');
} finally {
  for (const [file, content] of before) {
    if (!(overwrite && isNamed(file))) writeFileSync(file, content);
  }
}
yarn('run', '-T', 'eslint', '--fix', 'src/components/ui');
yarn('run', '-T', 'prettier', '--write', '--log-level', 'warn', 'src/components/ui');
