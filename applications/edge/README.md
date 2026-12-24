# @ovr/edge

The Cloudflare Worker that serves the built web app and `/api/health`. It receives no model key.

## Folders

- `src/application`: the Hono routes
- `src/health`: the health report
- `evaluation/pointing`: measures pointing models, see its README

## Read first

- `src/index.ts`
- `wrangler.jsonc`: assets and settings.
- Deploys happen only from GitHub Actions, see `documentation/deploy.md`.

## May import

Hono and Zod. Never `@ovr/web`.
