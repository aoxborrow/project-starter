# new-project

The new-project monorepo. `AGENTS.md` and `CLAUDE.md` are symlinks to this file.

**This site is hidden from search engines until launch.** Every page and file tells them not to index it. To launch, set `ALLOW_INDEXING` to `true` in `packages/web/indexing.ts` and deploy.

## Layout

Yarn 4 workspaces under `packages/*`, scope `@new-project/*`:

- **`packages/web`**: the site. Read [its README](packages/web/README.md) before you change it: the rules for the UI, the theme and the components are there.
- **`packages/backend`** or **`packages/edge`**: the API, described in its README. A site has one of the two: a Hono server, or a Cloudflare Worker that serves the built pages as well.
- **`packages/shared`**: the Zod schemas and types both sides use. It must stay browser-safe and framework-free.

`web` and the API may import `shared`. `web` reaches the API only over HTTP, and `shared` imports neither. `yarn lint:boundaries` enforces this (`eslint.config.boundaries.mjs`).

`docs/` is for the project's own docs and research.

## Setup

Requires Node 24 or later.

```bash
yarn install
yarn dev
```

The site runs on http://localhost:4000 and the API on http://localhost:4001. Local dev needs no env files. A package with settings lists them in its `.env.example`.

## Commands

Run from the repo root. Use `yarn workspace @new-project/<package> <script>` to target one package.

- `yarn dev`: site and API together (`yarn dev:web` for the site alone, `yarn dev:backend` or `yarn dev:edge` for the API). When either command exits, both stop. An API that crashes doesn't exit: it waits for a change to its files and starts again
- `yarn build`: build the site and check its pages
- `yarn lint`: boundaries, types, eslint and prettier
- `yarn lint:fix`: fix what eslint and prettier can
- `yarn test`: all unit tests. `yarn test <file>` runs one file
- `yarn typecheck`: types only
- `yarn lighthouse`: build the site and run Lighthouse on it, in the Chrome that is installed

### What to run when

- **Before a commit:** `yarn lint`, and `yarn test <file>` for the tests of what changed.
- **Before a push:** `yarn lint`, `yarn test` and `yarn build`. CI runs these three and nothing else.
- **Only when asked, or once at the end of a large change to how pages look or load:** `yarn lighthouse`. Never between commits. To run it on GitHub instead: `gh workflow run lighthouse.yml --ref <branch>`.

## Speed checks

Every limit is in `packages/web/speed-limits.ts`, and going over one is a failure.

- **Page weight**, on every build: the JavaScript a page loads first and its HTML, gzipped. Chunks that load later don't count. One page can have a limit of its own.
- **Lighthouse**, on demand: the scores and timings of the home page and any other page listed there, each the median of three runs.

The limits are there to start a conversation, not to be fought. When you hit one, look for an obvious cause: a large library imported for one small thing, code that could load on click, an image without a size. If there is one, fix it. If there isn't, stop and tell the site's owner the numbers and what they pay for, and let them decide whether to raise the limit. Never contort code to fit under a limit, and never raise one yourself.

## Dependencies

- Lint, format, type and test tools shared by every package live in the root `package.json`. Everything else lives in the package that uses it, a framework's eslint plugins included.
- Two TypeScript versions are installed. `yarn typecheck` uses version 7, under the alias `typescript-native`, but for a package whose framework has a checker of its own. `typescript` stays on 6 for the tools that don't support 7 yet, such as `typescript-eslint`.

## Conventions

- Import with the `@/` alias, never `../`. It points at the package root in `web` and at `src` in `backend` and `edge`
- Put any shape that crosses the HTTP boundary in `shared` as a Zod schema
- Name tests `*.test.ts` or `*.test.tsx`
- Prettier leaves Markdown and `docs/` alone
- A new package gets its own `eslint.config.mjs` built from `createEslintConfig` (`eslint.config.base.mjs`), a `vitest.config.ts`, a `tsconfig.json` that extends `tsconfig.base.json`, and its place in the graph in `eslint.config.boundaries.mjs`
