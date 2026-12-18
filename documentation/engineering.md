# Engineering

Stack, layout and the decisions that are already made. Read it before creating or moving any file.

## Architecture

```
browser (applications/web)                         edge (applications/edge)
  webcam + microphone                        Cloudflare Worker
  marks canvas and tracking                  holds the Gemini API key
  live session  <---- short lived token ---- issues tokens, limits use
       |                                     calls the pointing model
       |  audio + 1 fps video, direct           ^
       v                                        |  frame for a mark
  Gemini Live  ---- tool call: mark(object) --> browser --> edge
```

- **The browser talks to Gemini Live directly.** No server sits in the audio path, so it adds no hop. The browser authenticates with a short lived token issued by the edge, never with the real key.
- **Tools that touch the screen run in the browser** (draw, track). **Tools that touch the outside world run on the edge** (point, check, read a manual, search).
- **The edge is a Cloudflare Worker**, close to the user, free tier allows commercial use. It issues tokens, calls the pointing model and limits use per user.
- **Nothing stores frames.** A database comes with accounts and holds users, guide state and short summaries only.

## Stack

| layer | choice |
| --- | --- |
| Runtime and package manager | Bun 1.4, workspaces |
| Monorepo tasks | Turborepo |
| Language | TypeScript 7, strict |
| Web app | Vite 8, React 19 with the React Compiler, Tailwind CSS 4 |
| Edge | Cloudflare Workers, Hono, Wrangler |
| Validation | Zod 4 at every boundary |
| Model SDK | `@google/genai`, pinned to `v1beta` for live features |
| Lint and format | Oxlint with warnings as errors and the vendored anti-slop plugin, Oxfmt |
| Tests | `bun test` |
| Git hooks | Lefthook |
| CI | GitHub Actions, every action pinned by full commit SHA |

## Layout

```
.agents/          agent harness: AGENTS.md, MEMORY.md, rules, skills, subagents
.claude/          Claude Code entry point and symlinks into .agents
.github/          workflows, templates, CODEOWNERS, Dependabot
applications/web/         the PWA: camera, voice session, marks
applications/edge/        the Cloudflare Worker
packages/configuration/   tsconfig base, Oxlint and Oxfmt configs
tools/oxlint/anti-slop/   vendored Oxlint plugin
documentation/    the single source of truth
```

Inside an app, code is organized by feature, then by role. A feature is a folder with one-word modules: `camera/stream.ts`, `camera/preview.tsx`. See [code.md](./code.md).

## Boundaries

- `applications/web` never holds a long lived secret. Anything with a key lives in `applications/edge`.
- `applications/edge` never imports from `applications/web` and the other way round. Shared types go in a `packages/contracts` package, created the day the first type is shared, not before.
- Every value that crosses a boundary (a model answer, a request body, an environment variable) is parsed with Zod first.
- A module wraps at most one external library.

## Models

Model names and limits move every few weeks, so this table says what we use, what it does and when it was decided. The vendored skills `gemini-live-api-dev` and `gemini-api-dev` hold the current API details: read them before writing model code.

| job | model | status |
| --- | --- | --- |
| Voice, video and tool calls | Gemini Live: `gemini-4-live` on the free tier for the prototype, `gemini-live-1` on the paid tier | to confirm in step 1, measured on time to first word |
| Pointing at objects | A model trained to point, returning `[{"point": [y, x], "label": "..."}]` normalized to 0 to 1000. Gemini Robotics-ER is the first candidate | to choose in step 2, on the pointing test set |
| Reading manuals and checking steps | A fast, cheap Gemini model (Flash-Lite class) | to choose in step 3 |

Facts that changed since the first plan and must be checked again in step 1:

- The paid `gemini-live-1` model is served through the Live Interactions API (WebRTC from the browser, interaction-scoped tokens), while the free tier stays on the `BidiGenerateContent` WebSocket with constrained ephemeral tokens. The two paths are different code.
- The first plan assumed live sessions of about two minutes. The current Live documentation describes sessions that last much longer. Measure it before building resumption.

## Locked decisions

Each decision has a date. Changing one means writing a new line, not editing the old one.

- **2026-12-17**: Ovr is a visual copilot for step-by-step physical tasks, not a general assistant. First niche: assembly and installation.
- **2026-12-17**: Ovr runs on its own keys. No bring-your-own-key.
- **2026-12-18**: Version 1 is a PWA that starts with the computer webcam. Native apps and WebXR come later.
- **2026-12-18**: The browser connects to Gemini Live directly with short lived tokens. The real key lives only in the Cloudflare Worker.
- **2026-12-18**: Bun workspaces and Turborepo. One app per runtime: `applications/web` and `applications/edge`.
- **2026-12-18**: Vite and React instead of Next.js for the web app. The app is a client-only PWA with no server rendering, and the server work lives in the Worker.
- **2026-12-18**: Hono on the Worker, for typed routes that run unchanged in `bun test`.
- **2026-12-18**: Oxlint and Oxfmt with the anti-slop plugin vendored from antibody. No ESLint, no Prettier.
- **2026-12-18**: Config files live in `packages/configuration` and are passed with `--config`. The root keeps only what a tool cannot find anywhere else.
- **2026-12-18**: Commits follow `type(scope): summary`, one line, checked by a Lefthook script. No commitlint dependency.
- **2026-12-18**: No frames or video are stored anywhere.
- **2026-12-18**: Apps live in `applications/`. Folder names are long, lowercase words.
- **2026-12-18**: One Cloudflare Worker serves the built PWA as static assets and answers `/api/*`, so browser and API share an origin. `ALLOWED_ORIGIN` and CORS are removed; local development proxies `/api` from Vite to the Worker. Secrets are set with `wrangler secret put`; see [deploy.md](./deploy.md).
