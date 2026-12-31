# project-starter

A starting point for a new site: Yarn workspaces, TypeScript, ESLint, Prettier, Vitest, CI and speed checks, with a script that copies one flavor of it into a folder of yours.

| Flavor | What it is |
| --- | --- |
| `nextjs` | Next.js with Tailwind, shadcn and a [stylebook](https://github.com/aoxborrow/stylebook), and a Hono backend |

## Use it

Requires Node 24 or later and Yarn (`corepack enable` brings it).

```bash
npx giget gh:aoxborrow/project-starter /tmp/project-starter --force-clean
node /tmp/project-starter/setup.ts my-site nextjs ./my-site
```

The arguments are the site's name, the flavor and the folder. The script asks for the ones you leave out, copies the files, puts the name in them and runs `yarn install`. It makes no git repository and touches none.

A new site has a denim blue primary color, neutral grays, the Inter font and slightly tight corners. [Change the look](../packages/web-nextjs/README.md#change-the-look) says where each is set.

The folder may exist already, say as a repository with only docs in it. Nothing in it is overwritten: where it has a file of the same name, the starter's goes beside it (`README.starter.md`, `.gitignore.starter`), and the script lists what to merge. It stops at a folder that has a `package.json` or a `packages` folder.

A new site is hidden from search engines until you set `ALLOW_INDEXING` to `true` in its `packages/web/indexing.ts`.

## Work on it

The repository is a working project of its own, so `yarn install`, `yarn dev`, `yarn lint`, `yarn test` and `yarn build` run in it as they do in a site.

- Everything but the files below ends up in a site. The root [README.md](../README.md) is the site's, so it says `packages/web` for what is `packages/web-<flavor>` here.
- `setup.ts` leaves out, copies and renames, and never edits a config. Whatever only one flavor needs lives in that flavor's packages.
- `new-project` stands for the site's name, and `web-<flavor>` for `web`. The script replaces both wherever they appear.
- These stay here: this file, `setup.ts`, `LICENSE` and `.github/workflows/starter.yml`, which makes a site of each flavor and checks it.

To add a flavor, add its packages, a line in `FLAVORS` in `setup.ts` and its name in `starter.yml`. The root `dev` scripts name `web-nextjs` and `backend`, so they fit only the `nextjs` flavor as they are.

## License

[MIT](../LICENSE). A site made with it doesn't get the license file: how to license the site is up to you.
