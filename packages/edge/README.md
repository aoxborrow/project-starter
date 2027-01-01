# The edge

A Cloudflare Worker. Cloudflare serves the built pages from `packages/web/dist` as static assets, which costs nothing, and runs the Worker's code for `/api/*`.

- `src/index.ts` is the Worker. `/api/health` is its one route, and its answers have the shapes of the schemas in `packages/shared`. Its headers are its own: those of the pages are in `packages/web/headers.ts`.
- `wrangler.jsonc` is its setup on Cloudflare.

An address with no file runs the Worker too, for a plain 404. Those requests count toward the plan's Worker requests, as `/api/*` does.

## Commands

Run from the repo root.

- `yarn dev:edge`: the API alone, on http://localhost:4001, or on `API_PORT`. It serves no pages
- `yarn build && yarn workspace @new-project/edge start`: the built site as Cloudflare serves it, on http://localhost:8787
- `yarn deploy`: build the site and deploy it

## Deploy

`yarn deploy` is run by hand: nothing deploys by itself. The first time, run `yarn workspace @new-project/edge wrangler login`.

It creates a Worker named by `name` in `wrangler.jsonc`, or **replaces the one your account already has under that name**. The site is then public at `<name>.<account>.workers.dev`, which tells search engines not to index it, before and after launch.

For a domain on Cloudflare, add this to `wrangler.jsonc` and deploy again:

```jsonc
"routes": [{ "pattern": "example.com", "custom_domain": true }],
```

Three things are off in `wrangler.jsonc`: a public address for every uploaded version, logs of every request, which hold visitors' addresses, and wrangler's usage reports. A secret goes in with `wrangler secret put`, and in `packages/edge/.dev.vars` for local dev, which git ignores.
