# Engineering

Stack, layout and the decisions that are already made. Read it before creating or moving any file.

## Architecture

```
browser (applications/web)                         edge (applications/edge)
  webcam + microphone                        Cloudflare Worker
  marks canvas and tracking                  serves the built PWA
  the user's own model key                   later: GPT-Live relay
       |
       |  audio + 1 fps video, direct
       v
  Gemini Live  ---- tool call: mark(object) --> browser ---- frame ----> pointing model
```

- **Each user brings their own key.** It stays in their browser. The rules for it live in [keys.md](./keys.md).
- **Gemini comes first and needs no server.** The browser opens the live session and calls the pointing model itself.
- **GPT-Live comes second, through a relay.** OpenAI keeps project keys on a server, so the Worker exchanges the WebRTC offer with the user's key and stores nothing.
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
| Model SDK | `@google/genai`, pinned to `v1beta` for live features. GPT-Live later, over WebRTC without an SDK |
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
applications/mobile/      workspace shell for the phone app
applications/meta-quest/  workspace shell for the Meta Quest app
applications/edge/        the Cloudflare Worker
branding/         the logo in every format
packages/contracts/       shared schemas, live contracts, fake provider and overlay definitions
packages/gemini/          Gemini live and pointing provider
packages/openai/          OpenAI live and pointing provider
packages/live/            provider factory, soul, pointing dispatch and overlay streaming
packages/observability/   logs, spans, redaction and diagnostic sinks
packages/configuration/   tsconfig base, Oxlint and Oxfmt configs
tools/oxlint/anti-slop/   vendored Oxlint plugin
documentation/    the single source of truth
```

Inside an app, code is organized by feature, then by role. A feature is a folder with one-word modules: `camera/stream.ts`, `camera/preview.tsx`. See [code.md](./code.md).

## Boundaries

- `applications/web` ships no project-owned model key. A user's key is supplied at runtime and kept in browser memory by default; see [keys.md](./keys.md).
- The Worker stores no model key. A future GPT-Live relay receives the user's key once and forwards it without logging or storing it.
- `applications/edge` never imports from `applications/web` and the other way round. Shared types go in a `packages/contracts` package, created the day the first type is shared, not before.
- Every value that crosses a boundary (a model answer, a request body, an environment variable) is parsed with Zod first.
- A module wraps at most one external library.

## Models

Model names, prices and limits move every few weeks. Every fact below was read on 2026-12-18 from the linked source. The vendored skills `gemini-live-api-dev` and `gemini-api-dev` hold Gemini API details for the fallback; read them before writing Gemini code. Follow the [OpenAI Live overview](https://developers.openai.com/api/docs/guides/live) for GPT-Live.

Provider rule: **Gemini's free tier first, GPT-Live-1.2 later for quality, both behind one interface.** Comparing them with measurements is issue #5. GPT-Live returns no coordinates, so it still needs a pointing model.

| job | model | status |
| --- | --- | --- |
| Voice, video and tool calls | `gemini-4-live` on the free tier first. GPT-Live-1.2 (`gpt-live-1.2`) as the quality engine later | order chosen; compare in step 1 (#5), measured on time to first word |
| Pointing at objects | A model trained to point, returning `[{"point": [y, x], "label": "..."}]` normalized to 0 to 1000. Free Gemini candidates: `gemini-3.5-flash-lite` and `gemini-3.1-flash-lite` | to choose in step 2 (#14), on the pointing test set |
| Reading manuals and checking steps | A fast, cheap model (Flash-Lite class) | to choose in step 3 |

## Facts that changed

Each fact was read on 2026-12-18, with its source:

- **GPT-Live-1.2 model** ([model page](https://developers.openai.com/api/docs/models/gpt-live-1.2)): id `gpt-live-1.2`, input audio, text and video, output audio and text, endpoint `v1/live/sessions`, function calling. It listens, speaks and sees live video at the same time, full duplex.
- **No free tier for GPT-Live**: no free tier is listed on the [model page](https://developers.openai.com/api/docs/models/gpt-live-1.2) or the [pricing page](https://developers.openai.com/api/docs/pricing). [OpenRouter's OpenAI list](https://openrouter.ai/openai) has only `openai/gpt-live-1` (checked 2026-12-18), so GPT-Live-1.2 is reached through OpenAI directly.
- **Transport** ([WebRTC guide](https://developers.openai.com/api/docs/guides/voice-webrtc?api=live)): WebRTC. The browser makes an SDP offer; our Worker exchanges it with `POST /v1/live/sessions` using the API key, which never reaches the browser. Video is H.264, added with a send-only transceiver and `replaceTrack`. A data channel carries JSON events.
- **Video accuracy** ([WebRTC guide](https://developers.openai.com/api/docs/guides/voice-webrtc?api=live)): "GPT-Live samples and resizes incoming video frames. It may miss brief movements or misread small text, even when you stream high-resolution video." It returns no coordinates, so marks still need our own pointing model.
- **Delegation** ([delegation guide](https://developers.openai.com/api/docs/guides/live-delegation)): in Responses mode GPT-Live hands hard work to a Responses model (the docs start with `gpt-6-luna`) with custom function tools, MCP, web search or file search. In client mode our app runs the backend and returns results with `session.commentary.append` or `session.thinking.append`. Changing mode requires a new session.
- **Gemini free tier** ([pricing](https://aistudio.google.com/docs/pricing), [rate limits](https://aistudio.google.com/docs/rate-limits)): `gemini-4-live` free tier allows 65,000 tokens per minute and no requests per minute or per day limit is set. `gemini-live-1` free tier allows 5 requests per minute, 65,000 tokens per minute and 20 requests per day. On the free tier Google uses content to improve its products. Free `gemini-3.5-flash-lite` and `gemini-3.1-flash-lite` are pointing candidates.
- **Gemini transport** ([model page](https://aistudio.google.com/docs/models/gemini-live-1)): `gemini-live-1` runs on both the Live Interactions API (WebRTC and WebSocket) and `BidiGenerateContent`. `gemini-4-live` remains available for `BidiGenerateContent` integrations.
- **Unverified: Robotics-ER delisting**. The issue said Robotics-ER is no longer listed. On 2026-12-18 the [pricing page](https://aistudio.google.com/docs/pricing) still lists Gemini Robotics ER 2 Preview and Gemini Robotics ER 2 Streaming Preview (`gemini-robotics-er-2-preview`). This claim is not confirmed.
- **Session length** is still to measure in step 1 before building session resumption. The first plan assumed about two minutes.

## Cost per minute

GPT-Live bills voice sessions per second; backend model and tool use is billed separately by tokens ([model page](https://developers.openai.com/api/docs/models/gpt-live-1.2), [cost guide](https://developers.openai.com/api/docs/guides/voice-latency-cost?api=live), read 2026-12-18):

| state | price per minute |
| --- | --- |
| Active, audio only | $0.05 |
| Active, sharing video | $0.07 ($0.05 audio plus $0.02 video) |
| Standby | $0.02 |

Creating a WebRTC session bills 15 seconds of voice duration up front, credited against duration charges once the session runs. A camera session costs about $4.20 per hour ($0.07 x 60) plus backend tokens. The user pays it on their own key.

## Free tier

The free engine is the first one, behind one interface (issue #8), so development and demos run at zero cost. On the Gemini free tier Google uses content to improve its products ([pricing](https://aistudio.google.com/docs/pricing)); see [security.md](./security.md).

- `gemini-4-live`: 65,000 tokens per minute, no requests per minute or per day limit set ([rate limits](https://aistudio.google.com/docs/rate-limits), read 2026-12-18).
- `gemini-live-1`: 5 requests per minute, 65,000 tokens per minute, 20 requests per day on the free tier ([rate limits](https://aistudio.google.com/docs/rate-limits), read 2026-12-18).
- `gemini-3.5-flash-lite` and `gemini-3.1-flash-lite`: free of charge and pointing candidates ([pricing](https://aistudio.google.com/docs/pricing), read 2026-12-18).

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
- **2026-12-18**: The logo is the grained eclipse with cyan accents in `branding/`, with a flat ring mark for small sizes. This replaces the earlier rule against grain.
- **2026-12-18**: One Cloudflare Worker serves the built PWA as static assets and answers `/api/*`, so browser and API share an origin. `ALLOWED_ORIGIN` and CORS are removed; local development proxies `/api` from Vite to the Worker. Secrets are set with `wrangler secret put`; see [deploy.md](./deploy.md).
- **2026-12-18**: The live engine is GPT-Live-1.2 first, with Gemini behind the same interface as the free fallback. The Worker exchanges the browser's WebRTC offer with OpenAI; the OpenAI key never reaches the browser. The Gemini fallback keeps short lived tokens. This replaces the earlier Gemini-only engine decision.
- **2026-12-18**: No comments in code, except a short header comment at the top of a file when the file cannot be understood without it.
- **2026-12-18**: Each user brings their own model key. This replaces the 2026-12-17 decision that Ovr runs on its own keys.
- **2026-12-18**: Gemini's free tier is the first live engine, opened straight from the browser with the user's key. GPT-Live follows as the quality engine through a relay on the Worker that forwards the user's key and stores nothing. This replaces the GPT-Live first order and the short lived token decision.
- **2026-12-18**: Hosting stays on Cloudflare Workers.
- **2026-12-19**: Gemini Live Interactions opens `gemini-live-1` with `generation_config.thinking_level` set to `"minimal"`. With `"low"`, `"medium"` or `"high"`, tool orders can loop filler speech and stay `in_progress` without emitting `function_call`.
- **2026-12-19**: Local diagnostics live in `packages/observability` (`@ovr/observability`), a generic, React-free package for structured logs, events, spans, correlation context and sinks. The browser enables them only with `?debug=1`, writes ordered console lines with `[gemini]`, `[overlay]`, `[point]` prefixes, keeps a bounded local buffer and exports JSONL for sharing. Redaction strips keys, auth headers, secret URLs, audio, images, base64, frames, SDP and tokens before any sink, and transcript or tool text is captured only in local diagnostic mode. No remote telemetry now; Langfuse or OpenTelemetry can plug in later through the sink seam.
- **2026-12-20**: Provider code lives in `packages/gemini` and `packages/openai`. Shared schemas, live contracts, the fake provider and tool definitions live in `packages/contracts`; provider selection, the soul and pointing dispatch live in `packages/live`. Apps import only shared packages, never a provider SDK. The web app calls both providers directly with the user's key first; a stateless Worker relay stays the fallback if OpenAI CORS blocks the browser. `applications/mobile` and `applications/meta-quest` are workspace shells until their own issues.
