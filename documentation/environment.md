# Environment

Every environment variable and the one place it belongs. Read it before adding or changing a variable.

## Rules

- Ovr has no model key of its own, so no variable holds one. A user's key is typed into the app and stays in their browser.
- `applications/web` only reads variables prefixed with `VITE_`, and those are public by definition. Never put a key in one.
- Every variable is parsed with Zod when the app starts. A missing or malformed variable fails loudly.
- Real `.env` and `.dev.vars` files are ignored by git and unreadable for agents.

## Variables

The app has none. The deploy uses:

| variable | where it lives | used by |
| --- | --- | --- |
| `CLOUDFLARE_API_TOKEN` | secret of the GitHub environment `production` | the publish step of `deploy.yml` |
| `CLOUDFLARE_ACCOUNT_ID` | secret of the GitHub environment `production` | the publish step of `deploy.yml`; `bun run deploy` in `applications/edge` refuses to run without it |
| `WRANGLER_OUTPUT_FILE_PATH` | set by `deploy.yml` | wrangler writes the published address there |

See [deploy.md](./deploy.md).

Variables are added here in the same branch that starts using them.
