# The backend

A Hono API that runs on Node from its TypeScript source, with tsx, so it has no build step.

- `src/server.ts` starts the process and shuts it down. It listens on `PORT`, or 4001 without one.
- `src/app.ts` mounts every route, with the health check, the 404 and the error handler.
- `src/v1.ts` holds the public `/v1` API. A query is validated with a schema from `packages/shared`, and every error has the shape of `errorResponseSchema`.
- `src/logger.ts` writes JSON lines in production and readable ones in dev. In a handler, `c.var.log` is the request's own logger.

The site calls it at `/api/*`, which its proxy forwards here without the `/api`. `.env.example` lists what can be set.

`yarn workspace @new-project/backend dev` runs it alone, and `yarn workspace @new-project/backend start` runs it as production does.

## A site without a backend

1. Delete `packages/backend`.
2. In `packages/web-nextjs`, delete `proxy.ts`, `lib/api.ts`, `.env.example`, `components/BackendStatus.tsx` and its test, and take `BackendStatus` out of `app/page.tsx`.
3. In `packages/web-nextjs/scripts/lighthouse.ts`, take out the backend's `start(…)`, the `waitFor` on its port and `BACKEND_URL`, and wait for `SITE` in place of `/api/health`.
4. Empty `packages/shared/src/api.ts` of what nothing uses, or delete the package and take it out of the site's `package.json` and `next.config.ts`.
5. In the root `package.json`, delete `dev:backend` and `dev:web`, make `dev` run `yarn workspace @new-project/web-nextjs dev`, and take out `concurrently`.
6. Run `yarn install`, and take the backend out of the root README.
