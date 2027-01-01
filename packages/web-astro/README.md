# The site

Astro, built to plain files, with Tailwind. It has no React, and a page has no JavaScript unless something on it has a `<script>`. So far it is a hello-world page that shows whether the API is up.

- `src/pages` holds the pages: `src/pages/about.astro` is `/about`. Each one puts its content in `src/layouts/Base.astro`, which has the `<head>`.
- `/api/*` is the Worker's, in `packages/edge`, which also serves the built pages. In dev, `astro.config.ts` forwards it to port 4001, or to `API_PORT`.
- `src/indexing.ts` holds `ALLOW_INDEXING`, the one switch for search engines. While it is `false`, a meta tag on every page and an `X-Robots-Tag` header on every page and file say `noindex`, and `yarn lighthouse` skips the one audit that fails for it.
- `headers.ts` holds the headers of the pages and files. The build writes them to `dist/_headers`, which Cloudflare reads.
- `public/robots.txt` allows crawling even while the site is hidden, since a crawler it blocked would never see the `noindex`. It names no sitemap: there is none yet.
- `src/speed-limits.ts` holds every speed limit, and the root README says what to do at one. `scripts/page-weight.ts` weighs the built pages. `scripts/lighthouse.ts` serves them with `packages/edge` on port 4100, beside `yarn dev`, and leaves its reports in `.lighthouse`.
- `scripts/check-pages.ts` fails the build on a link that leads nowhere on the site, and on invalid HTML.

There is no 404 page: the Worker answers an unknown address with a line of text. To have one, add `src/pages/404.astro` and set `"not_found_handling": "404-page"` under `assets` in `packages/edge/wrangler.jsonc`.

## Commands

Run from the repo root.

- `yarn workspace @new-project/web-astro dev`: the site without the API. `--port 4200` picks its port
- `yarn workspace @new-project/web-astro page-weight`: weigh the pages of the last build again
- `yarn workspace @new-project/web-astro check-pages`: check the links and the HTML of the last build again

**When another project has port 4001**, set `API_PORT` in the shell. Both the API and the site's dev server read it, and nothing else does: a build and the deployed Worker ignore it. A `.env` file can't set it.

```bash
API_PORT=4201 yarn dev
```

To run the two in terminals of their own, set it in both.

## UI

**Scripts.** A `<script>` in a component is bundled for the browser. Import only types from `shared` in one: a schema brings Zod with it.

**Colors.** The palettes are in `tailwind.colors.js`: Tailwind's own, plus `denim`, a muted blue. `brand` is another name for `denim`, `primary` is another name for `brand`, and `gray` is Tailwind's neutral. Every palette has all nineteen stops, 50 to 950 by fifties.

**Tokens.** A component takes its colors from the tokens in `src/styles/theme.css`, never a hex code:

- shadcn's set: `background`, `foreground`, `card`, `popover`, `muted`, `primary`, `secondary`, `accent`, `destructive`, `border`, `input`, `ring`, `chart-1` to `chart-5` and `sidebar-*`.
- `ui-50` to `ui-950`: the gray scale in a form that follows the theme. `gray-*` stays fixed, for what is dark in both.
- `primary-*` shifts one stop lighter in dark mode. `brand-*` and `denim-*` don't.

There is a light and a dark theme: `.dark` on `<html>` or on any element. The site has no switch yet, so it is light; `/stylebook` has one.

**Stylebook.** http://localhost:4000/stylebook shows the theme and the components' stories: the type, the palettes and tokens, and the theme's radii, shadows and spacing. Its panel switches between light and dark.

- It is [`@aoxborrow/stylebook`](https://github.com/aoxborrow/stylebook), added in `astro.config.ts`. `stylebook.config.ts` says what it shows. The package's README documents both.
- Only `astro dev` serves it, and a build has none of it. The classes only stories use are in `src/stylebook/stylebook.css`.
- It is written for React and runs on Preact here: `react` and `react-dom` in `package.json` are aliases of `@preact/compat`, and dev dependencies like `preact` itself. They are for the stylebook alone, so no page imports them.
- A component's stories go beside it as `<Component>.stories.ts`, and show up under Components, in the category their title names (`Content/Logo`). `src/components/Logo.stories.ts` is the one to copy: `args` are the component's props, and `slot` is the HTML inside it.

### Change the look

- **Brand color:** the `brand` line in `tailwind.colors.js`. Point it at one of Tailwind's palettes (`twColors.blue`), or write your own as `denim` is written: 50, 950 and only the stops you care about in between. The rest are filled in.
- **Gray scale:** the `gray` line in the same file.
- **Corners:** `--radius` in `src/styles/theme.css`.
- **Font:** `fonts` in `astro.config.ts`. Keep its variable named `--font-sans`. `/stylebook` loads the font by itself, in `src/stylebook/stylebook.css`, so change it there too.
- **Favicon:** `public/icon.svg` can't read the theme, so put the new color's hex code in it.

Then look at `/stylebook` in light and dark.
