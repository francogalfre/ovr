# Environment

Every environment variable and the one place it belongs. Read it before adding or changing a variable.

## Rules

- A secret lives in exactly one place: the Worker. Locally in `applications/edge/.dev.vars`, in production as a Wrangler secret (`wrangler secret put`).
- `applications/web` only reads variables prefixed with `VITE_`, and those are public by definition. Never put a key in one.
- Every variable is parsed with Zod when the app starts. A missing or malformed variable fails loudly.
- `.env.example` and `.dev.vars.example` list names, never values. Real files are ignored by git and unreadable for agents.

## Web app (`applications/web`)

| variable | example | what it is |
| --- | --- | --- |
| `VITE_EDGE_URL` | `http://localhost:8787` | Base URL of the Worker that issues tokens and points at objects |

## Worker (`applications/edge`)

| variable | kind | what it is |
| --- | --- | --- |
| `GEMINI_API_KEY` | secret | The Gemini API key. Only the Worker ever sees it |
| `ALLOWED_ORIGIN` | plain, in `wrangler.jsonc` | The web app origin allowed to call the Worker |

Variables are added to these tables in the same branch that starts using them.
