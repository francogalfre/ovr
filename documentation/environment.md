# Environment

Every environment variable and the one place it belongs. Read it before adding or changing a variable.

## Rules

- Ovr has no model key of its own, so no variable holds one. A user's key is typed into the app and stays in their browser.
- `applications/web` only reads variables prefixed with `VITE_`, and those are public by definition. Never put a key in one.
- Every variable is parsed with Zod when the app starts. A missing or malformed variable fails loudly.
- Real `.env` and `.dev.vars` files are ignored by git and unreadable for agents.

## Variables

None today. The deploy workflow reads `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` from repository secrets, see [deploy.md](./deploy.md).

Variables are added here in the same branch that starts using them.
