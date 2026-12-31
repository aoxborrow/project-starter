// Runs Lighthouse on the built site, three times a page, and fails when the median misses a limit
// (speed-limits.ts). It uses the Chrome that is installed (CHROME_PATH picks another) and
// Lighthouse's own defaults: a phone on slow 4G. The reports go to .lighthouse.
import { spawn } from 'node:child_process';
import { appendFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { launch } from 'chrome-launcher';
import lighthouse from 'lighthouse';
import { ALLOW_INDEXING } from '@/indexing';
import { LIGHTHOUSE, LIGHTHOUSE_PAGES } from '@/speed-limits';

const RUNS = 3;
const REPORTS = '.lighthouse';
// beside the ports of `yarn dev`, which can stay up
const SITE_PORT = 4100;
const BACKEND_PORT = 4101;
const SITE = `http://localhost:${SITE_PORT}`;
// left out of the scores: color contrast, which is the site owner's choice, and the audit that fails
// a page for its noindex, which a hidden site has on purpose
const SKIPPED_AUDITS = ['color-contrast', ...(ALLOW_INDEXING ? [] : ['is-crawlable'])];

type Metric = keyof typeof LIGHTHOUSE;
const SCORES: Metric[] = ['performance', 'accessibility', 'bestPractices', 'seo'];
const passes = (metric: Metric, value: number) =>
  SCORES.includes(metric) ? value >= LIGHTHOUSE[metric] : value <= LIGHTHOUSE[metric];

// each in a process group of its own, so stopping it stops what yarn started too
function start(args: string[], env: Record<string, string>) {
  const server = spawn('yarn', args, {
    detached: true,
    env: { ...process.env, ...env },
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  server.on('exit', code => {
    if (code) fail(`yarn ${args.join(' ')} stopped: is its port in use?`);
  });
  return server;
}

function stopServers() {
  for (const { pid, exitCode } of servers) if (pid && exitCode === null) process.kill(-pid);
}

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

const servers = [
  start(['workspace', '@new-project/backend', 'start'], {
    PORT: String(BACKEND_PORT),
    LOG_LEVEL: 'warn',
  }),
  start(['start', '--port', String(SITE_PORT)], {
    BACKEND_URL: `http://localhost:${BACKEND_PORT}`,
  }),
];
process.on('exit', stopServers);
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => process.exit(1));

async function waitFor(url: string) {
  for (let tries = 0; tries < 60; tries++) {
    const up = await fetch(url).then(
      res => res.ok,
      () => false
    );
    if (up) return;
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  fail(`${url} did not answer in 30 seconds`);
}

async function run(page: string, report: string): Promise<Record<Metric, number>> {
  // a GitHub runner has no room for Chrome's sandbox, and only this site is opened
  const chromeFlags = ['--headless=new', ...(process.env.CI ? ['--no-sandbox'] : [])];
  const chrome = await launch({ chromeFlags });
  try {
    const result = await lighthouse(SITE + page, {
      port: chrome.port,
      output: 'html',
      skipAudits: SKIPPED_AUDITS,
    });
    if (!result || result.lhr.runtimeError) {
      fail(`${page}: ${result?.lhr.runtimeError?.message ?? 'Lighthouse gave no result'}`);
    }
    writeFileSync(`${REPORTS}/${report}.html`, String(result.report));
    const { categories, audits } = result.lhr;
    const score = (id: string) => Math.round((categories[id]?.score ?? 0) * 100);
    const value = (id: string) => audits[id]?.numericValue ?? Infinity;
    return {
      performance: score('performance'),
      accessibility: score('accessibility'),
      bestPractices: score('best-practices'),
      seo: score('seo'),
      largestContentfulPaint: Math.round(value('largest-contentful-paint')),
      cumulativeLayoutShift: Number(value('cumulative-layout-shift').toFixed(3)),
      totalBlockingTime: Math.round(value('total-blocking-time')),
    };
  } finally {
    chrome.kill();
  }
}

rmSync(REPORTS, { recursive: true, force: true });
mkdirSync(REPORTS);
await waitFor(`http://localhost:${BACKEND_PORT}/health`);
await waitFor(`${SITE}/api/health`);

const table = [
  '| Page | Metric | Median | Limit | Runs | |',
  '| --- | --- | --- | --- | --- | --- |',
];
let missed = 0;
for (const page of LIGHTHOUSE_PAGES) {
  const name = page.replaceAll('/', '-').slice(1) || 'home';
  const runs: Record<Metric, number>[] = [];
  for (let i = 1; i <= RUNS; i++) runs.push(await run(page, `${name}-${i}`));
  for (const metric of Object.keys(LIGHTHOUSE) as Metric[]) {
    const values = runs.map(result => result[metric]);
    const median = values.toSorted((a, b) => a - b)[Math.floor(RUNS / 2)] ?? NaN;
    const ok = passes(metric, median);
    if (!ok) missed++;
    table.push(
      `| ${page} | ${metric} | ${median} | ${LIGHTHOUSE[metric]} | ${values.join(', ')} | ${ok ? 'pass' : '**FAIL**'} |`
    );
  }
}

table.push('', `Skipped: ${SKIPPED_AUDITS.join(', ')}.`);
if (!ALLOW_INDEXING) table.push('', 'The site is hidden from search engines (indexing.ts).');
console.log(`\n${table.join('\n')}\n`);
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Lighthouse\n\n${table.join('\n')}\n`);
}
process.exit(missed > 0 ? 1 : 0);
