# The site

Astro, built to plain files, with Tailwind, React and shadcn on Base UI. So far it is a hello-world page that shows whether the API is up. Read the [UI](#ui) rules below before you change how anything looks.

- `app/pages` holds the pages: `app/pages/about.astro` is `/about`. Each one puts its content in `app/layouts/Base.astro`, which has the `<head>`. The folder is `app` and not Astro's usual `src` (`srcDir` in `astro.config.ts`).
- A React component in a page is plain HTML until it has a `client:` directive: `<ApiStatus client:load />`. Then the page loads React and the component's own code. A page with no such component loads no React.
- `/api/*` is the Worker's, in `packages/edge`, which also serves the built pages. In dev, `astro.config.ts` forwards it to port 4001.
- `indexing.ts` holds `ALLOW_INDEXING`, the one switch for search engines. While it is `false`, a meta tag on every page and an `X-Robots-Tag` header on every page and file say `noindex`, and `yarn lighthouse` skips the one audit that fails for it.
- `headers.ts` holds the headers of the pages and files. The build writes them to `dist/_headers`, which Cloudflare reads.
- `public/robots.txt` allows crawling even while the site is hidden, since a crawler it blocked would never see the `noindex`. It names no sitemap: there is none yet.
- `speed-limits.ts` holds every speed limit, and the root README says what to do at one. `scripts/page-weight.ts` weighs the built pages. `scripts/lighthouse.ts` serves them with `packages/edge` on port 4100, beside `yarn dev`, and leaves its reports in `.lighthouse`.
- `scripts/check-pages.ts` fails the build on a link that leads nowhere on the site, and on invalid HTML.

There is no 404 page: the Worker answers an unknown address with a line of text. To have one, add `app/pages/404.astro` and set `"not_found_handling": "404-page"` under `assets` in `packages/edge/wrangler.jsonc`.

## Commands

Run from the repo root.

- `yarn workspace @new-project/web-astro-react dev`: the site without the API
- `yarn workspace @new-project/web-astro-react page-weight`: weigh the pages of the last build again
- `yarn workspace @new-project/web-astro-react check-pages`: check the links and the HTML of the last build again
- `yarn workspace @new-project/web-astro-react ui:add <name>`: add a shadcn component to `components/ui`
- `yarn workspace @new-project/web-astro-react ui:style`: rebuild the shadcn components after changing a style rule

## UI

The components and the theme are stock shadcn, at this site's colors. What differs from stock is listed here, and nothing else should: change the tokens before changing a component.

**Colors.** The palettes are in `tailwind.colors.js`: Tailwind's own, plus `denim`, a muted blue. `brand` is another name for `denim`, `primary` is another name for `brand`, and `gray` is Tailwind's neutral. Every palette has all nineteen stops, 50 to 950 by fifties.

**Tokens.** A component takes its colors from the tokens in `app/theme.css`, never a hex code:

- shadcn's set: `background`, `foreground`, `card`, `popover`, `muted`, `primary`, `secondary`, `accent`, `destructive`, `border`, `input`, `ring`, `chart-1` to `chart-5` and `sidebar-*`.
- `ui-50` to `ui-950`: the gray scale in a form that follows the theme. `gray-*` stays fixed, for what is dark in both.
- `primary-*` shifts one stop lighter in dark mode. `brand-*` and `denim-*` don't.

There is a light and a dark theme: `.dark` on `<html>` or on any element. The site has no switch yet, so it is light.

Two lint rules of the site's own keep the themes in step (`eslint/`):

- `site/theme-colors`: a raw `gray-*` or `*-white` color class fails, since it stays the same in dark. Use a token or a `ui-*` step, give it a `dark:` color for the same utility, or add `dark:same` when it is meant to stay as it is. `text-white` passes.
- `site/dark-colors`: a class under `dark:` may only set a color. The two themes differ in shades and never in structure, so `dark:border-2`, `dark:hidden` and `dark:opacity-50` fail.

In an `.astro` file, write a list of classes as `class={cn(…)}`. The first rule doesn't read `class:list`.

**UI components.** The shadcn components are in `components/ui`. Build from them before writing anything new.

- Never edit `components/ui` by hand. Each file is built from its stock copy in `components/ui/.upstream` by the rules in `scripts/shadcn-style.ts`. The rules are four fixes to bugs the stock components come with, and one that imports `cn` from `lib/utils`. There are no look rules: a component looks as shadcn drew it. If one ever has to change, add a rule and run `ui:style`. Add or refresh a component with `ui:add`. A test fails a hand edit.
- Components that work together (a dialog and its trigger, tabs) go in one `.tsx` file, with one `client:` directive where a page uses it. Each directive starts a React of its own, and they share no context.
- The site's own components go in `components/`, outside `ui`.
- Icons are Lucide's. One of the site's own is a component in `components/icons`, one file each. The logo is `components/Logo.tsx`, with its mark in `components/icons/LogoMark.tsx`.
- An element that only looks like a button or a badge takes the component's classes through `cn()`: `cn(buttonVariants({ variant: 'outline' }), 'w-full')`. Lint refuses the bare call.

### Change the look

- **Brand color:** the `brand` line in `tailwind.colors.js`. Point it at one of Tailwind's palettes (`twColors.blue`), or write your own as `denim` is written: 50, 950 and only the stops you care about in between. The rest are filled in.
- **Gray scale:** the `gray` line in the same file, and `baseColor` in `components.json` to match. `gray-*` is always the scale chosen here, not Tailwind's own gray.
- **Corners:** `--radius` in `app/theme.css`.
- **Font:** `fonts` in `astro.config.ts`. Keep its variable named `--font-sans`.
- **Favicon:** `public/icon.svg` can't read the theme, so put the new color's hex code in it.
