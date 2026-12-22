# Engineering

Stack, layout and the decisions that are already made. Read it before creating or moving any file.

## Architecture

```
browser (applications/web)                    edge (applications/edge)
  webcam + microphone                      Cloudflare Worker
  marks canvas and tracking                serves the built PWA
  user picks Gemini or OpenAI              static files only
  the user's own model key
       |
       |  audio + 1 fps video, direct from the browser
       v
  Gemini Live or GPT-Live 1.2 ---- tool call: overlay / sketch / diagram / clear --> browser
                                                                             |
                                                       frame, direct        v
                                                       pointing or sketch model
```

- **Each user brings their own key.** It stays in their browser. The rules for it live in [keys.md](./keys.md).
- **Both providers are called directly from the browser.** The user picks Gemini or OpenAI in the app and pastes their own key. The preflight of `api.openai.com/v1/live/sessions`, `/v1/responses` and `generativelanguage.googleapis.com` allows any origin (checked 2026-12-22). A full session with a real key is not verified yet; see [keys.md](./keys.md) for what OpenAI hides from the browser.
- **The Worker only serves static files.** A relay for OpenAI is added only if a real session proves it is needed.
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
| Model access | `fetch`, WebRTC and WebSocket, without a provider SDK. Gemini requests use `v1beta` |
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
packages/contracts/       types and Zod schemas shared across packages
packages/shared/          SOUL.md, skills, tool definitions and instruction builders: one identity for both providers
packages/gemini/          Gemini live and pointing provider, organized by role
packages/openai/          OpenAI live and pointing provider, organized by role
packages/live/            provider-agnostic: session factory, answer service selection, pointing and sketching
packages/observability/   logs, spans, redaction and diagnostic sinks
packages/configuration/   tsconfig base, Oxlint and Oxfmt configs
tools/oxlint/anti-slop/   vendored Oxlint plugin
documentation/    the single source of truth
```

Inside an app, code is organized by feature, then by role. A feature is a folder with one-word modules: `camera/stream.ts`, `camera/preview.tsx`. See [code.md](./code.md).

Provider packages are the exception, as the maintainer asked: inside `packages/gemini` and `packages/openai`, code is organized by role, not by feature. Each has `controllers/` to orchestrate the live session, `services/` for HTTP calls, `tools/` to map tools to the provider shape, `events/` to parse and dispatch, and `peer/` for WebRTC; `packages/gemini` also has `video/`.

Dependencies go one way: `packages/contracts`, then `packages/shared` and the provider packages, then `packages/live`, then applications.

## Boundaries

- `applications/web` ships no project-owned model key. A user's key is supplied at runtime and kept in browser memory by default; see [keys.md](./keys.md).
- The Worker only serves static files. It receives no model key: both keys stay in the browser and are sent directly to Google or OpenAI, see [keys.md](./keys.md).
- `applications/edge` never imports from `applications/web` and the other way round. Shared types go in a `packages/contracts` package, created the day the first type is shared, not before.
- Every value that crosses a boundary (a model answer, a request body, an environment variable) is parsed with Zod first.
- A module wraps at most one external library.

## Models

Model names, prices and limits move every few weeks. Every fact below was read on 2026-12-18 from the linked source. The vendored skills `gemini-live-api-dev` and `gemini-api-dev` hold Gemini API details for the fallback; read them before writing Gemini code. Follow the [OpenAI Live overview](https://developers.openai.com/api/docs/guides/live) for GPT-Live.

Provider rule: **Users pick Gemini or OpenAI in the app and paste their own key.** Both are called directly from the browser. Comparing them with measurements is issue #5. GPT-Live returns no coordinates, so it still needs a pointing model.

| job | model | status |
| --- | --- | --- |
| Voice, video and tool calls | `gemini-live-1` (live), `gpt-live-1.2` (live) | both in use; `gpt-live-1.2` delegates tool work to `gpt-6-luna` |
| Pointing at objects | `gemini-3.5-flash-lite` and `gpt-6-luna` | in use |
| Sketches without a ready drawing | `gemini-helium` (thinking `low`) with `gemini-3.5-flash-lite` as rescue, and `gpt-6-luna` | in use |
| Common things and diagrams | None: ready drawings in `applications/web/public/pictures.json`, diagrams laid out in the browser | in use |
| Reading manuals and checking steps | Planned, not built | later |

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
- **2026-12-22**: Both providers are called directly from the browser with the user's own key. CORS preflight allows it for OpenAI and Gemini, and the Worker only serves static files. A full session with a real key on each provider is not verified yet; if OpenAI's successful answer is not readable from the browser, a stateless relay on the Worker follows.
- **2026-12-22**: Inside a provider package, code is organized by role rather than by feature: `controllers/`, `services/`, `tools/`, `events/`, `peer/`, and `video/` in Gemini. This is an exception to [code.md](./code.md) that the maintainer asked for.
- **2026-12-22**: `packages/shared` holds the single identity for both providers: `SOUL.md`, skills, tool definitions and instruction builders. Gemini runs everything in one live model with `SOUL.md` plus skills. GPT-Live 1.2 is the voice and delegates tool work to a Responses model: the voice gets `SOUL.md` plus `delegation.md`, the backend gets `backend.md` plus skills. Files live in `packages/shared/src/soul` and `packages/shared/src/skills`.
- **2026-12-22**: The `sketch` tool draws an object from an idea with the provider's answer model and returns strokes. Like `overlay` and `clear`, it runs in the browser.
- **2026-12-22**: Agents open and squash merge the pull request of every finished branch once CI is green, without waiting for the maintainer. This replaces the rule that the maintainer approves each pull request first.
- **2026-12-22**: `applications/web` ships a hand-written service worker emitted by a Vite plugin from the real build output, with a cache name derived from the shell contents. It precaches the build shell, answers only same-origin GET requests for shell files and navigations (network first for HTML with the cached page after 4 seconds, cache first for every other shell file), deletes old caches on activate and never caches provider requests, keys, frames or audio. It registers only in production builds and never reloads the page.
- **2026-12-22**: Phones (coarse pointer) open the rear camera, computers the front one, and only a camera that reports `environment` is shown unmirrored. A switch replaces the track without reconnecting: the old stream and the session copy stop before the new one opens, every mark except diagrams is dropped, pointing answers that started on the old camera are discarded, and a failed switch returns to the previous camera.
- **2026-12-22**: During a session no video leaves while the tab is hidden, while the camera track is muted, or after 120 seconds without user speech, a user transcript or a tool call; the camera stays on while Ovr speaks. Neither provider gives a speech started event, so a local level check on the microphone track resumes video at the first sound. It records nothing and ignores a muted microphone. The local preview stays and tapping the camera button also resumes. An ended camera track is reopened when the page is visible. The screen is held awake with the Wake Lock API where it exists.
- **2026-12-22**: Below 640 px the header collapses into one settings button, and coarse pointers get targets of at least 44 px from `styles/global.css`.
- **2026-12-22**: Marks are clean thin lines, white by default, with seven optional ink colors, a quiet Umbra outline, no glow and no pulse. This replaces the Signal mark color.
- **2026-12-22**: One `sketch` call draws up to six things with one answer model request, as SVG path data in a 100 square viewBox, checked against a character whitelist before it reaches the canvas. Gemini tries `gemini-3.8-flash` with thinking `low` and falls back once to `gemini-3.5-flash-lite`, 15 seconds each ([thinking levels](https://aistudio.google.com/docs/thinking), read 2026-12-22). The browser lays the drawings out in a grid inside the visible frame.
- **2026-12-22**: Marks follow their object with 2D patch tracking in a same-origin module worker (`applications/web/src/tracking`), from the camera frame the pointing request saw. It runs while a session is active and the camera is on. A lost mark fades, never moves to an ambiguous match, and may be asked for again at most three times. Sketches never move, flat surfaces are not tracked, and marks last 30 seconds unless `keep` is set. Augmented reality and mobile are not built.
- **2026-12-22**: A diagram never goes through a second model. The `diagram` tool carries only boxes and links, and `applications/web/src/diagram` lays them out and paints them in screen space with no network request. A new diagram, or a new sketch without `at`, replaces the previous diagram and every sketch without `at`; a diagram stays until replaced or cleared and tracking ignores it. When a diagram cannot fit with 13 px text, it folds into up to three bands and then drops the details.
- **2026-12-22**: Diagrams use a `diagram` tool: the live model sends boxes and links, and the browser lays them out and draws them without a second model. The sketch model drew boxes without names and arrows that did not meet.
- **2026-12-22**: Common things are drawn from a library of 1,173 OpenMoji line drawings (CC BY-SA 4.0, credited in the README), found by the emoji the live model sends. No model request, no cost. `tools/pictures/build.ts` generates the file; it stays under the OpenMoji license.
- **2026-12-22**: Anything else goes to `gemini-helium` with thinking `low`. This replaces `gemini-3.8-flash`, which took 80 seconds or failed as overloaded in every measured attempt. Measured on a free key on this date: `gemini-helium` drew one thing in 2.1 to 3.5 seconds and six in 6.4 to 10.1 seconds, with the best strokes of the five setups compared; `gemini-3.5-flash-lite` took 1.1 to 3 seconds for one with clearly worse strokes. The fast model starts when the first one fails or after 8 seconds, and the first good answer wins. A Gemini request that answers 503 is sent once more after half a second.
- **2026-12-22**: A diagram takes an optional `placement`, the side of the screen where the user points. If that side is too narrow to show the detail of each box, it uses the whole screen.
- **2026-12-22**: The `outline` mark takes its contour from the same pointing request as the other marks, as 8 to 40 polygon points, not segmentation masks: "Image segmentation is not supported in Gemini 3.x" ([Gemini 3.5 notes](https://aistudio.google.com/docs/whats-new-gemini-3.5), read 2026-12-22), which covers `gemini-3.5-flash-lite`, and the pointing model is not switched without a measurement. OpenAI is asked for the same points. A contour that is missing, has too few or too many points, touches itself, is tiny, spans over 85 percent of the frame or does not surround the point of the same answer becomes a box. Tracking moves the whole polygon, anchored on its middle or, when that has no texture, between the middle and an edge. Contour quality, the extra latency and both providers with a real key are not measured.
