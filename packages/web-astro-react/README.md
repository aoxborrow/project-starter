# The site

Astro, built to plain files, with Tailwind, React and shadcn on Base UI. So far it is a hello-world page that shows whether the API is up. Read the [UI](#ui) rules below before you change how anything looks.

- `src/pages` holds the pages: `src/pages/about.astro` is `/about`. Each one puts its content in `src/layouts/Base.astro`, which has the `<head>`.
- A React component in a page is plain HTML until it has a `client:` directive: `<ApiStatus client:load />`. Then the page loads React and the component's own code. A page with no such component loads no React.
- `/api/*` is the Worker's, in `packages/edge`, which also serves the built pages. In dev, `astro.config.ts` forwards it to port 4001, or to `API_PORT`.
- `src/indexing.ts` holds `ALLOW_INDEXING`, the one switch for search engines. While it is `false`, a meta tag on every page and an `X-Robots-Tag` header on every page and file say `noindex`, and `yarn lighthouse` skips the one audit that fails for it.
- `headers.ts` holds the headers of the pages and files. The build writes them to `dist/_headers`, which Cloudflare reads.
- `public/robots.txt` allows crawling even while the site is hidden, since a crawler it blocked would never see the `noindex`. It names no sitemap: there is none yet.
- `src/speed-limits.ts` holds every speed limit, and the root README says what to do at one. `scripts/page-weight.ts` weighs the built pages. `scripts/lighthouse.ts` serves them with `packages/edge` on port 4100, beside `yarn dev`, and leaves its reports in `.lighthouse`.
- `scripts/check-pages.ts` fails the build on a link that leads nowhere on the site, and on invalid HTML.

There is no 404 page: the Worker answers an unknown address with a line of text. To have one, add `src/pages/404.astro` and set `"not_found_handling": "404-page"` under `assets` in `packages/edge/wrangler.jsonc`.

## Commands

Run from the repo root.

- `yarn workspace @new-project/web-astro-react dev`: the site without the API. `--port 4200` picks its port
- `yarn workspace @new-project/web-astro-react page-weight`: weigh the pages of the last build again
- `yarn workspace @new-project/web-astro-react check-pages`: check the links and the HTML of the last build again
- `yarn workspace @new-project/web-astro-react ui:add <name>`: add a shadcn component to `src/components/ui`
- `yarn workspace @new-project/web-astro-react ui:style`: rebuild the shadcn components after changing a style rule

**When another project has port 4001**, set `API_PORT` in the shell. Both the API and the site's dev server read it, and nothing else does: a build and the deployed Worker ignore it. A `.env` file can't set it.

```bash
API_PORT=4201 yarn dev
```

To run the two in terminals of their own, set it in both.

## UI

The components and the theme are stock shadcn, at this site's colors. What differs from stock is listed here, and nothing else should: change the tokens before changing a component.

**Colors.** The palettes are in `tailwind.colors.js`: Tailwind's own, plus `denim`, a muted blue. `brand` is another name for `denim`, `primary` is another name for `brand`, and `gray` is Tailwind's neutral. Every palette has all nineteen stops, 50 to 950 by fifties.

**Tokens.** A component takes its colors from the tokens in `src/styles/theme.css`, never a hex code:

- shadcn's set: `background`, `foreground`, `card`, `popover`, `muted`, `primary`, `secondary`, `accent`, `destructive`, `border`, `input`, `ring`, `chart-1` to `chart-5` and `sidebar-*`.
- `ui-50` to `ui-950`: the gray scale in a form that follows the theme. `gray-*` stays fixed, for what is dark in both.
- `primary-*` shifts one stop lighter in dark mode. `brand-*` and `denim-*` don't.

There is a light and a dark theme: `.dark` on `<html>` or on any element. The site has no switch yet, so it is light; `/stylebook` has one.

Two lint rules of the site's own keep the themes in step (`eslint/`). `/stylebook` is exempt from both.

- `site/theme-colors`: a raw `gray-*` or `*-white` color class fails, since it stays the same in dark. Use a token or a `ui-*` step, give it a `dark:` color for the same utility, or add `dark:same` when it is meant to stay as it is. `text-white` passes.
- `site/dark-colors`: a class under `dark:` may only set a color. The two themes differ in shades and never in structure, so `dark:border-2`, `dark:hidden` and `dark:opacity-50` fail.

In an `.astro` file, write a list of classes as `class={cn(…)}`. The first rule doesn't read `class:list`.

**UI components.** The shadcn components are in `src/components/ui`. Build from them before writing anything new.

- Never edit `src/components/ui` by hand. Each file is built from its stock copy in `src/components/ui/.upstream` by the rules in `scripts/shadcn-style.ts`. The rules are four fixes to bugs the stock components come with, and one that imports `cn` from `src/lib/utils`. There are no look rules: a component looks as shadcn drew it. If one ever has to change, add a rule and run `ui:style`. Add or refresh a component with `ui:add`. A test fails a hand edit.
- Components that work together (a dialog and its trigger, tabs) go in one `.tsx` file, with one `client:` directive where a page uses it. Each directive starts a React of its own, and they share no context.
- The site's own components go in `src/components/`, outside `ui`.
- Icons are Lucide's. One of the site's own is a component in `src/components/icons`, one file each, and shows up on the stylebook's icons page by itself. It passes its props to its `<svg>`, since that page sizes it with a `style`. The logo is `src/components/Logo.tsx`, with its mark in `src/components/icons/LogoMark.tsx`.
- An element that only looks like a button or a badge takes the component's classes through `cn()`: `cn(buttonVariants({ variant: 'outline' }), 'w-full')`. Lint refuses the bare call.

**Stylebook.** http://localhost:4000/stylebook shows the theme on real components: two boards of shadcn cards (Patterns), every component's stories, the type, the icons the code uses, the palettes and tokens, and the theme's radii, shadows and spacing. Its panel switches between light and dark.

- It is [`@aoxborrow/stylebook`](https://github.com/aoxborrow/stylebook), added in `astro.config.ts`. `stylebook.config.ts` says what it shows. The package's README documents both.
- Only `astro dev` serves it, and a build has none of it. Its classes are in `src/stylebook/stylebook.css`. Nothing outside `src/stylebook` imports from it.
- A pattern is a file named `<Name>.pattern.tsx` under `src/stylebook/patterns`, whose default export is the component. It shows up by itself.
- A component's stories go beside it as `<Component>.stories.tsx`, in Storybook's format, and show up under Components, in the category its title names (`Content/Logo`). `src/components/Logo.stories.tsx` is the one to copy. Storybook isn't installed: a stories file takes its `Meta` and `StoryObj` types from `@aoxborrow/stylebook/csf`.
- An `.astro` component's stories go in `<Component>.stories.ts`. They import the component from its `.astro` file, with its props as `args` and the HTML inside it as `slot`, and have no `render`.
- The stock components' stories come from the package, so there are none in `src/components/ui`. `stylebook.test.ts` fails a stock component without stories, and a component with stories that the site doesn't use.

### Change the look

- **Brand color:** the `brand` line in `tailwind.colors.js`. Point it at one of Tailwind's palettes (`twColors.blue`), or write your own as `denim` is written: 50, 950 and only the stops you care about in between. The rest are filled in.
- **Gray scale:** the `gray` line in the same file, and `baseColor` in `components.json` to match. `gray-*` is always the scale chosen here, not Tailwind's own gray.
- **Corners:** `--radius` in `src/styles/theme.css`.
- **Font:** `fonts` in `astro.config.ts`. Keep its variable named `--font-sans`. `/stylebook` loads the font by itself, in `src/stylebook/stylebook.css`, so change it there too.
- **Favicon:** `public/icon.svg` can't read the theme, so put the new color's hex code in it.

Then look at `/stylebook` in light and dark.
