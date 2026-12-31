// adds shadcn components in the site style (README.md, UI components): runs
// the shadcn CLI's `add`, keeps what it wrote to src/components/ui/ as the stock copy in
// src/components/ui/.upstream/, then rebuilds the component from it with scripts/shadcn-style.ts
//
//   yarn workspace @new-project/web-astro-react ui:add card            add a component
//   yarn workspace @new-project/web-astro-react ui:add card --overwrite refresh its stock copy from upstream
//
// A component already here is never changed without --overwrite and its name, even when one
// being added depends on it.
//
// The CLI is run with `yarn dlx` at the version pinned here rather than installed, so it adds
// nothing to the lockfile and can't become a runtime dependency. Anything the CLI writes outside
// src/components/ui/ is reported: CSS is put back (variables go into src/styles/theme.css by hand), and
// other files are left for review
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  SITE_COMPONENTS,
  UI_DIR,
  UPSTREAM_DIR,
  VERSIONS_FILE,
  reportUnmatched,
  styleComponents,
  upstreamPath,
} from './shadcn-style';

const SHADCN = 'shadcn@4.24.1';
const WEB_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PACKAGE_JSON = path.join(WEB_DIR, 'package.json');
// dependencies the CLI mustn't install, because the site has its own in their place
const SKIPPED_DEPENDENCIES: string[] = [];
// where the CLI writes: the components, and the hooks and lib files they come with
const CLI_WRITES = /^(src\/components\/ui\/[^/]+\.tsx|src\/hooks\/.+|src\/lib\/.+)$/;
const SKIPPED_DIRS = new Set(['node_modules', '.next', 'generated', 'public', '.git']);

type Snapshot = Map<string, { hash: string; content: Buffer }>;

// every file in the workspace the CLI could write to, by path relative to it
function snapshot(dir = WEB_DIR, out: Snapshot = new Map()): Snapshot {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIPPED_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) snapshot(full, out);
    else if (entry.isFile()) {
      const content = fs.readFileSync(full);
      const hash = createHash('sha256').update(content).digest('hex');
      out.set(path.relative(WEB_DIR, full), { hash, content });
    }
  }
  return out;
}

// lines in `after` that aren't in `before`, for reporting what the CLI injected into a file
function addedLines(before: string, after: string): string[] {
  const seen = new Set(before.split('\n'));
  return after.split('\n').filter(line => line.trim() && !seen.has(line));
}

type Deps = Record<string, string>;
type PackageJson = { dependencies?: Deps; devDependencies?: Deps } & Record<string, unknown>;
const DEP_FIELDS = ['dependencies', 'devDependencies'] as const;
const YARN_LOCK = path.resolve(WEB_DIR, '../../yarn.lock');

function lockHash(): string {
  if (!fs.existsSync(YARN_LOCK)) return '';
  return createHash('sha256').update(fs.readFileSync(YARN_LOCK)).digest('hex');
}

function readVersions(): Record<string, { style: string; cli: string; added: string }> {
  if (!fs.existsSync(VERSIONS_FILE)) return {};
  return JSON.parse(fs.readFileSync(VERSIONS_FILE, 'utf8')) as Record<
    string,
    { style: string; cli: string; added: string }
  >;
}

async function main() {
  const args = process.argv.slice(2);
  const overwrite = args.includes('--overwrite');
  const names = args.filter(a => !a.startsWith('-'));
  const own = names.filter(name => SITE_COMPONENTS.includes(name));
  if (own.length) {
    console.error(
      `${own.join(', ')}: the site's own, written by hand (README.md, UI components), so not added`
    );
    process.exit(1);
  }
  if (!names.length) {
    console.error('usage: ui:add <component...> [--overwrite]');
    process.exit(1);
  }

  const before = snapshot();
  const packageText = fs.readFileSync(PACKAGE_JSON, 'utf8');
  const pkg = JSON.parse(packageText) as PackageJson;

  // list the skipped dependencies as installed for the CLI's run, which then leaves them out
  const masked = { ...pkg, dependencies: { ...pkg.dependencies } };
  for (const dep of SKIPPED_DEPENDENCIES) masked.dependencies[dep] ??= '*';
  fs.writeFileSync(PACKAGE_JSON, `${JSON.stringify(masked, null, 2)}\n`);
  let failure: unknown;
  const lockBefore = lockHash();
  // ctrl-c reaches the CLI too, which exits and makes execFileSync throw, so the restores below
  // still run; without this handler node would exit before them
  const onSigint = () => console.warn('interrupted; restoring package.json and protected files');
  process.on('SIGINT', onSigint);
  try {
    // --overwrite keeps the CLI from asking about each component a named one depends on that is
    // here already (button, for carousel); those are put back below
    execFileSync('yarn', ['dlx', '-q', SHADCN, 'add', ...names, '--yes', '--overwrite'], {
      cwd: WEB_DIR,
      stdio: ['ignore', 'inherit', 'inherit'],
    });
  } catch (error) {
    failure = error;
  }

  // put package.json back, keeping any dependency the CLI really added; if the CLI left it
  // unreadable, fall back to the original
  let added: string[];
  try {
    const afterPkg = JSON.parse(fs.readFileSync(PACKAGE_JSON, 'utf8')) as PackageJson;
    for (const dep of SKIPPED_DEPENDENCIES) {
      if (!pkg.dependencies?.[dep]) delete afterPkg.dependencies?.[dep];
    }
    added = DEP_FIELDS.flatMap(field =>
      Object.keys(afterPkg[field] ?? {}).filter(d => !pkg[field]?.[d])
    );
    fs.writeFileSync(
      PACKAGE_JSON,
      added.length ? `${JSON.stringify(afterPkg, null, 2)}\n` : packageText
    );
  } catch (error) {
    added = [];
    fs.writeFileSync(PACKAGE_JSON, packageText);
    failure ??= error;
  }
  if (added.length) console.warn(`the CLI added dependencies: ${added.join(', ')}`);

  // the CLI's install ran with the skipped dependencies listed, so tidy the lockfile, even when
  // the CLI failed or was interrupted after installing
  if (added.length || lockHash() !== lockBefore) {
    try {
      execFileSync('yarn', ['install'], { cwd: WEB_DIR, stdio: 'inherit' });
    } catch (error) {
      console.warn('yarn install failed; run it again, or revert yarn.lock, before committing');
      failure ??= error;
    }
  }
  process.off('SIGINT', onSigint);

  // whether or not the CLI or the install failed, put back the files it must not change: the
  // site's hand-written components and any CSS
  // a file that was here and the CLI overwrote is put back: a component another one depends on,
  // a hook, src/lib/utils. The exception is a component named with --overwrite, which is how one is
  // refreshed; a site component can't be named, so it is always put back, and never taken for a
  // stock one below. Only where the CLI writes, so an edit made elsewhere meanwhile is left alone
  const afterCli = snapshot();
  const kept: string[] = [];
  for (const [file, was] of before) {
    const now = afterCli.get(file);
    if (!now || now.hash === was.hash) continue;
    if (!CLI_WRITES.test(file) || /\.(stories|test)\.tsx?$/.test(file)) continue;
    const named =
      file.startsWith('src/components/ui/') && names.includes(path.basename(file, '.tsx'));
    if (overwrite && named) continue;
    fs.writeFileSync(path.join(WEB_DIR, file), was.content);
    kept.push(file);
  }
  if (kept.length) console.log(`kept as they were: ${kept.join(', ')}`);

  const after = snapshot();
  const written = [...after.keys()].filter(
    f => f !== 'package.json' && before.get(f)?.hash !== after.get(f)?.hash
  );
  const stock: string[] = [];
  const others: string[] = [];
  for (const file of written) {
    const full = path.join(WEB_DIR, file);
    const name = path.basename(file, '.tsx');
    const inUi = path.dirname(full) === UI_DIR && file.endsWith('.tsx');
    if (inUi) {
      stock.push(name);
    } else if (file.endsWith('.css')) {
      // CSS goes into src/styles/theme.css by hand
      const previous = before.get(file)?.content.toString('utf8') ?? '';
      const lines = addedLines(previous, after.get(file)!.content.toString('utf8'));
      if (before.has(file)) fs.writeFileSync(full, before.get(file)!.content);
      else fs.rmSync(full);
      console.warn(`put back ${file}; the CLI wrote these lines, to add by hand if needed:`);
      for (const line of lines) console.warn(`  ${line}`);
    } else {
      others.push(file);
    }
  }
  if (failure) {
    if (stock.length || others.length) {
      console.warn('the CLI failed after writing these; review or discard them:');
      for (const file of [...stock.map(n => `src/components/ui/${n}.tsx`), ...others]) {
        console.warn(`  ${file}`);
      }
    }
    throw failure;
  }

  // keep what the CLI wrote as the stock copy, recording where it came from
  fs.mkdirSync(UPSTREAM_DIR, { recursive: true });
  const versions = readVersions();
  const today = new Date().toISOString().slice(0, 10);
  for (const name of stock) {
    fs.copyFileSync(path.join(UI_DIR, `${name}.tsx`), upstreamPath(name));
    versions[name] = { style: 'base-vega', cli: SHADCN, added: today };
  }
  const sorted = Object.fromEntries(Object.entries(versions).sort(([a], [b]) => (a < b ? -1 : 1)));
  fs.writeFileSync(VERSIONS_FILE, `${JSON.stringify(sorted, null, 2)}\n`);

  if (stock.length) {
    const { unmatched } = await styleComponents(stock);
    reportUnmatched(unmatched);
    console.log(`added in the site style: ${stock.join(', ')}`);
  } else {
    console.log('the CLI wrote no component (already installed? use --overwrite to refresh)');
  }
  if (others.length) {
    console.warn(`the CLI also wrote these, which the style script doesn't cover; review them:`);
    for (const file of others) console.warn(`  ${file}`);
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
