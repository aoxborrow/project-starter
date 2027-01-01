// Copies one flavor of the starter into a folder, new or existing, and installs it there:
//
//   node setup.ts <name> <flavor> <folder>
//
// It asks for whatever is missing. It never changes the starter, and never overwrites a file: where
// the folder has one already, the starter's goes beside it with .starter in its name.
// It runs before anything is installed, so it uses only what comes with Node.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline/promises';

// The packages each flavor is made of. Its web-<flavor> becomes web
const FLAVORS: Record<string, string[]> = {
  'nextjs': ['web-nextjs', 'backend', 'shared'],
  'astro': ['web-astro', 'edge', 'shared'],
  'astro-bejamas': ['web-astro-bejamas', 'edge', 'shared'],
  'astro-react': ['web-astro-react', 'edge', 'shared'],
};

// What stays behind, as paths from the starter's root: what is about the starter itself, and what
// git ignores
const LEAVE_OUT = [
  /^(LICENSE|setup\.ts|\.github\/README\.md|\.github\/check-copies\.ts|\.github\/workflows\/starter\.yml)$/,
  /^\.yarn\/(?!releases|patches|plugins)/,
  /^\.claude\/(?!launch\.json$)/,
  /^packages\/[^/]+\/(build|dist|out)$/,
  /(^|\/)(\.git|node_modules|\.next|\.astro|\.wrangler|\.vercel|\.lighthouse|coverage|\.idea|\.vscode|\.DS_Store)$/,
  /(^|\/)\.(env|dev\.vars)(?!\.example$)[^/]*$/,
  /(\.pem|\.tsbuildinfo|\.log|\/next-env\.d\.ts)$/,
];

const starter = import.meta.dirname;
const stat = (file: string) => fs.lstatSync(file, { throwIfNoEntry: false });

function stop(message: string): never {
  console.error(message);
  process.exit(1);
}

async function readArguments() {
  const args = process.argv.slice(2);
  const questions = [
    'Name (my-site): ',
    `Flavor (${Object.keys(FLAVORS).join(', ')}): `,
    'Folder: ',
  ];
  if (args.length < questions.length) {
    if (!process.stdin.isTTY) stop('Usage: node setup.ts <name> <flavor> <folder>');
    const prompt = createInterface({ input: process.stdin, output: process.stdout });
    for (const question of questions.slice(args.length)) args.push(await prompt.question(question));
    prompt.close();
  }
  const [name = '', flavor = '', folder = ''] = args.map(arg => arg.trim());
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) {
    stop(
      `"${name}" can't be a name: use lowercase letters, digits and single dashes, like my-site`
    );
  }
  if (!Object.hasOwn(FLAVORS, flavor)) {
    stop(`No flavor "${flavor}". There is: ${Object.keys(FLAVORS).join(', ')}`);
  }
  if (!folder) stop('Which folder does the site go in?');
  return { name, flavor, target: path.resolve(folder.replace(/^~(?=\/|$)/, homedir())) };
}

function checkTarget(target: string) {
  // The real path of the nearest folder that exists, so a link can't lead back into the starter
  let existing = target;
  while (!fs.existsSync(existing)) existing = path.dirname(existing);
  if (`${fs.realpathSync(existing)}/`.startsWith(`${fs.realpathSync(starter)}/`)) {
    stop('The folder is inside the starter. Pick one outside it');
  }
  if (!fs.statSync(existing).isDirectory()) stop(`${existing} is not a folder`);
  for (const file of ['package.json', 'packages']) {
    if (stat(path.join(target, file))) stop(`${target} already has ${file}. Nothing was copied`);
  }
}

// Every file to copy, as paths from the starter's root
function listFiles(flavor: string, target: string, folder = ''): string[] {
  return fs.readdirSync(path.join(starter, folder), { withFileTypes: true }).flatMap(entry => {
    const file = path.posix.join(folder, entry.name);
    if (LEAVE_OUT.some(pattern => pattern.test(file))) return [];
    if (folder === 'packages' && !FLAVORS[flavor]?.includes(entry.name)) return [];
    if (!entry.isDirectory()) return [file];
    // The starter's docs folder only holds a placeholder
    if (file === 'docs' && stat(path.join(target, file))) return [];
    return listFiles(flavor, target, file);
  });
}

// The root's scripts without the ones that name a package left behind. Of the rest, dev:<flavor> is
// the flavor's dev
function pickScripts(packageJson: string, flavor: string) {
  const root = JSON.parse(packageJson) as { scripts: Record<string, string> };
  const leftBehind = Object.values(FLAVORS)
    .flat()
    .filter(name => !FLAVORS[flavor]?.includes(name));
  const naming = new RegExp(`\\b(${leftBehind.join('|')})(?![\\w-])`);
  root.scripts = Object.fromEntries(
    Object.entries(root.scripts)
      .filter(([, command]) => !naming.test(command))
      .map(([script, command]) => [script.replace(`:${flavor}`, ''), command])
  );
  return `${JSON.stringify(root, null, 2)}\n`;
}

const { name, flavor, target } = await readArguments();
checkTarget(target);

const rename = (text: string) =>
  text.replaceAll(`web-${flavor}`, 'web').replaceAll('new-project', name);

// Plan every copy and look for trouble before the first write
const conflicts: string[] = [];
const copies = listFiles(flavor, target).flatMap(file => {
  const from = path.join(starter, file);
  let to = path.join(target, rename(file));
  // A file where the starter has a folder
  let parent = path.dirname(to);
  while (!fs.existsSync(parent)) parent = path.dirname(parent);
  if (!fs.statSync(parent).isDirectory()) stop(`${parent} is not a folder. Nothing was copied`);
  if (stat(to)) {
    const { dir, name: base, ext } = path.parse(to);
    const beside = path.join(dir, `${base}.starter${ext}`);
    if (stat(beside)) stop(`${beside} is in the way. Nothing was copied`);
    // A link only gives README.md a second name, so there is nothing in it to merge
    if (fs.lstatSync(from).isSymbolicLink()) {
      conflicts.push(`${rename(file)} (the starter links it to ${fs.readlinkSync(from)})`);
      return [];
    }
    conflicts.push(`${rename(file)} -> ${path.basename(beside)}`);
    to = beside;
  }
  return [{ from, to }];
});

const renamed: string[] = [];
for (const { from, to } of copies) {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  const { mode } = fs.lstatSync(from);
  if (fs.lstatSync(from).isSymbolicLink()) {
    fs.symlinkSync(fs.readlinkSync(from), to);
    continue;
  }
  const text = fs.readFileSync(from, 'utf8');
  const ours = rename(
    from === path.join(starter, 'package.json') ? pickScripts(text, flavor) : text
  );
  if (ours === text) {
    fs.copyFileSync(from, to, fs.constants.COPYFILE_EXCL);
  } else {
    fs.writeFileSync(to, ours, { flag: 'wx', mode });
    renamed.push(to);
  }
}

// The lockfile is right but for the packages' new names, which a CI machine would refuse to change
const yarn = (...args: string[]) => execFileSync('yarn', args, { cwd: target, stdio: 'inherit' });
yarn('install', '--no-immutable');
// A longer or shorter name can move a line break
yarn('prettier', '--write', '--ignore-unknown', '--log-level', 'warn', ...renamed);

console.log(`\n${name} is in ${target}. Start it there with: yarn dev`);
if (conflicts.length > 0) {
  console.log(
    "\nThese files were there already and are unchanged. Merge the starter's in by hand:"
  );
  for (const conflict of conflicts) console.log(`  ${conflict}`);
}
