# The site

Next.js (App Router), Tailwind and shadcn on Base UI. So far it is a hello-world page that shows whether the backend is up. Read the [UI](#ui) rules below before you change how anything looks.

- `proxy.ts` forwards `/api/*` to the backend with the prefix stripped, so the browser never needs the backend's address. In production it requires `BACKEND_URL`.
- `indexing.ts` holds `ALLOW_INDEXING`, the one switch for search engines. While it is `false`, the pages' metadata and an `X-Robots-Tag` header on every response say `noindex`, and `yarn lighthouse` skips the one audit that fails for it.
- `app/robots.ts` makes `robots.txt`. It allows crawling even while the site is hidden, since a crawler it blocked would never see the `noindex`. It names no sitemap: there is none yet.
- `app/not-found.tsx` is the 404 page.
- `speed-limits.ts` holds every speed limit, and the root README says what to do at one. `scripts/page-weight.ts` weighs the pages from what `next build` wrote. `scripts/lighthouse.ts` starts the built site and its backend on ports 4100 and 4101, beside `yarn dev`, and leaves its reports in `.lighthouse`.
- `AGENTS.md` holds notes that `next dev` writes for agents and keeps up to date.

## Commands

Run from the repo root.

- `yarn workspace @new-project/web-nextjs dev`: the site without the backend
- `yarn workspace @new-project/web-nextjs page-weight`: weigh the pages of the last build again
- `yarn workspace @new-project/web-nextjs ui:add <name>`: add a shadcn component to `components/ui`
- `yarn workspace @new-project/web-nextjs ui:stories <name>`: copy in the stories for a stock component
- `yarn workspace @new-project/web-nextjs ui:style`: rebuild the shadcn components after changing a style rule

## UI

The components and the theme are stock shadcn, at this site's colors. What differs from stock is listed here, and nothing else should: change the tokens before changing a component.

**Colors.** The palettes are in `tailwind.colors.js`: Tailwind's own, plus `brand` (the brand's color, Tailwind's blue). `primary` is another name for `brand`, and `gray` is Tailwind's neutral. Every palette has all nineteen stops, 50 to 950 by fifties.

**Tokens.** A component takes its colors from the tokens in `app/theme.css`, never a hex code:

- shadcn's set: `background`, `foreground`, `card`, `popover`, `muted`, `primary`, `secondary`, `accent`, `destructive`, `border`, `input`, `ring`, `chart-1` to `chart-5` and `sidebar-*`.
- `ui-50` to `ui-950`: the gray scale in a form that follows the theme. Use it for text, borders and fills that need to read in light and dark. `gray-*` stays fixed, for what is dark in both.
- `primary-*` shifts one stop lighter in dark mode. `brand-*` doesn't. The `primary` token is a fill under a white label, the same in both, so write colored text as `text-primary-600`.

There is a light and a dark theme: `.dark` on `<html>` or on any element. The site has no switch yet, so it is light; `/stylebook` has one.

Two lint rules of the site's own keep the themes in step (`eslint/`). `/stylebook` is exempt from both.

- `site/theme-colors`: a raw `gray-*` or `*-white` color class fails, since it stays the same in dark. Use a token or a `ui-*` step, give it a `dark:` color for the same utility, or add `dark:same` when it is meant to stay as it is. `text-white` passes.
- `site/dark-colors`: a class under `dark:` may only set a color. The two themes differ in shades and never in structure, so `dark:border-2`, `dark:hidden` and `dark:opacity-50` fail.

**Corners.** `--radius` in `theme.css` is 0.5rem, a little tighter than shadcn's 0.625rem. Every `rounded-*` class is a multiple of it, as in stock shadcn (`rounded-lg` is the value itself), so that one number sets how round the site is. Don't write a radius in pixels.

**Pointer.** Buttons and other things that can be clicked get a pointer cursor from a base rule in `app/globals.css`.

**UI components.** The shadcn components the stylebook's boards need are in `components/ui`. Build from them before writing anything new.

- Never edit `components/ui` by hand. Each file is built from its stock copy in `components/ui/.upstream` by the rules in `scripts/shadcn-style.ts`. The rules are four fixes to bugs the stock components come with, and one that imports `cn` from `lib/utils`. There are no look rules: a component looks as shadcn drew it. If one ever has to change, add a rule and run `ui:style`. Add or refresh a component with `ui:add`. A test fails a hand edit.
- The site's own components go in `components/`, outside `ui`.
- Icons are Lucide's. One of the site's own is a component in `components/icons`, one file each, and shows up on the stylebook's icons page by itself. It passes its props to its `<svg>`, since that page sizes it with a `style`. The logo is `components/Logo.tsx`, with its mark in `components/icons/LogoMark.tsx`.
- An element that only looks like a button or a badge takes the component's classes through `cn()`: `cn(buttonVariants({ variant: 'outline' }), 'w-full')`. Lint refuses the bare call.

**Stylebook.** http://localhost:4000/stylebook shows the theme on real components: two boards of shadcn cards (Patterns), every component's stories, the type, the icons the code uses, the palettes and tokens, and the theme's radii, shadows and spacing. Its panel switches between light and dark.

- It is [`@aoxborrow/stylebook`](https://github.com/aoxborrow/stylebook) on a route: `app/stylebook/[[...path]]` holds the page and the loaders that import the site's files, and `stylebook.config.ts` says what it shows. The package's README documents both.
- Only `next dev` serves it. Its route file is `page.dev.tsx`, and its classes are in `app/stylebook/stylebook.css`, so a build has none of it. Nothing outside `app/stylebook` imports from it.
- Everything it shows is bundled for the browser, so a pattern or a component with stories can't be a server component.
- A pattern is a file named `<Name>.pattern.tsx` under `app/stylebook/patterns`, whose default export is the component. It shows up by itself.
- A component's stories go beside it as `<Component>.stories.tsx`, in Storybook's format, and show up under Components, in the category its title names (`Content/Logo`). `components/Logo.stories.tsx` is the one to copy. Storybook isn't installed: the stylebook reads the stories itself, and a stories file takes its `Meta` and `StoryObj` types from `@aoxborrow/stylebook/csf`.
- The stock components' stories are the package's, copied in beside them. After adding a component with `ui:add`, copy its stories with `yarn workspace @new-project/web-nextjs ui:stories <name>`. `stylebook.test.ts` fails a stock component without stories, and a component with stories that the site doesn't use.

### Change the look

- **Brand color:** the `brand` line in `tailwind.colors.js`. Give it another Tailwind palette (`twColors.teal`) or your own stops (`{ 50: '#…', 500: '#…', 950: '#…' }`; the ones you leave out are filled in).
- **Gray scale:** the `gray` line in the same file, and `baseColor` in `components.json` to match. `gray-*` is always the scale chosen here, not Tailwind's own gray.
- **Corners:** `--radius` in `app/theme.css`.
- **Font:** the `next/font` import in `app/layout.tsx`. Keep its variable named `--font-sans`.
- **Favicon:** `app/icon.svg` can't read the theme, so put the new color's hex code in it.

Then look at `/stylebook` in light and dark. White text on `--primary` needs a contrast of 4.5:1: if the brand's 600 is too light for that, use a darker stop in `app/theme.css`.
