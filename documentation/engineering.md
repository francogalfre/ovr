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
- **Nothing stores frames.** There is no server database. With the user's opt-in, a short text memory stays in IndexedDB on the device, see [agent.md](./agent.md#memory). A server one would come with accounts.

## Stack

| layer | choice |
| --- | --- |
| Runtime and package manager | Bun 1.4, workspaces |
| Monorepo tasks | Turborepo |
| Language | TypeScript 7, strict |
| Web app | Vite 8, React 19 with the React Compiler, Tailwind CSS 4 |
| Edge | Cloudflare Workers, Hono, Wrangler |
| Validation | Zod 4 at every boundary |
| 3D | Three.js 0.187, loaded on the first 3D object; CC0 GLB models from our own origin |
| Room mode | 8th Wall engine binary `@8thwall/engine-binary` 1.0.0, self hosted, loaded only when room mode starts |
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

Model names, prices and limits move every few weeks. Every fact below was read on 2026-12-22 from the linked source. The vendored skills `gemini-live-api-dev` and `gemini-api-dev` hold Gemini API details; read them before writing Gemini code. Follow the [OpenAI Live overview](https://developers.openai.com/api/docs/guides/live) for GPT-Live.

The user picks Gemini or OpenAI in the app and pastes their own key. Neither provider is a fallback for the other.

| job | Gemini | OpenAI |
| --- | --- | --- |
| Voice, video and tool calls | `gemini-live-1` | `gpt-live-1.2`, which delegates tool work to `gpt-6-luna` |
| Transport | WebRTC, Live Interactions ([docs](https://aistudio.google.com/docs/live-api/live-interactions)) | WebRTC with a data channel ([guide](https://developers.openai.com/api/docs/guides/voice-webrtc?api=live)) |
| Pointing and step checks | `gemini-3.5-flash-lite` | `gpt-6-luna`, since GPT-Live returns no coordinates |
| Sketches with no ready drawing | `gemini-helium` (thinking `low`), `gemini-3.5-flash-lite` as rescue | `gpt-6-luna` |
| 3D objects with no ready model | `gemini-helium` (thinking `low`), as a JSON scene of solids, one request per object | `gpt-6-luna` |
| Live price | token based, $0.005 / min audio in, about $0.015 / min video, $0.018 / min audio out ([pricing](https://aistudio.google.com/docs/pricing)) | $0.05 / min, $0.07 with video ([model page](https://developers.openai.com/api/docs/models/gpt-live-1.2)) |
| Free tier for live | yes: 5 requests per minute, 65,000 tokens per minute, 20 requests per day ([rate limits](https://aistudio.google.com/docs/rate-limits)) | not found |
| Data use | free: used to improve products, with human review. Paid: not used for that ([terms](https://aistudio.google.com/docs/terms)) | not used for training unless you opt in ([data controls](https://developers.openai.com/api/docs/guides/your-data)) |

Common things and diagrams need no model: ready drawings in `applications/web/public/pictures.json`, diagrams laid out in the browser. Step checks use the pointing model. Reading a photo uses the drawing model.

Full prices, session estimates and billing rules are in [costs.md](./costs.md). Data terms are in [security.md](./security.md).

GPT-Live samples and resizes incoming video frames, so it may miss brief movements or misread small text ([WebRTC guide](https://developers.openai.com/api/docs/guides/voice-webrtc?api=live)). Gemini Live Interactions has no 15 minute audio or 2 minute video cutoff ([docs](https://aistudio.google.com/docs/live-api/live-interactions)). A long session has not been tried.

How GPT-Live works, read on 2026-12-18 and still what the code relies on:

- **Transport** ([WebRTC guide](https://developers.openai.com/api/docs/guides/voice-webrtc?api=live)): the browser makes the SDP offer. Video is H.264, added with a send-only transceiver and swapped with `replaceTrack`. A data channel carries JSON events.
- **Delegation** ([delegation guide](https://developers.openai.com/api/docs/guides/live-delegation)): in Responses mode GPT-Live hands tool work to a Responses model with custom functions, MCP, web search or file search. In client mode the app runs the backend and returns results with `session.commentary.append` or `session.thinking.append`. Ovr uses Responses mode. Changing mode needs a new session.

## Outlines cut on the device

Measured on 2026-12-23 on a 12 core computer, not a phone. The tuning and held out sets now have 17 public domain photos each, with reference polygons and real pointing boxes (`boxes.json`), and each point request asks for one object. The score is intersection over union (IoU) with the reference, higher is better. The parameters below were frozen on the tuning set; the held out set was run afterwards.

With the real pointing boxes:

| | tuning, color cut | tuning, color plus model | held out, color cut | held out, color plus model |
| --- | --- | --- | --- | --- |
| mean IoU of the box alone | 0.550 | 0.550 | 0.620 | 0.620 |
| mean IoU of the outlines drawn | 0.821 | 0.888 | 0.791 | 0.848 |
| runs drawn as a box (of 17) | 0 | 0 | 0 | 0 |
| outlines under 0.6 | 1 | 0 | 2 | 2 |

The color cut takes a GrabCut style single round: color mixtures inside and outside the box, neighbor contrast links and a max flow. A second round with mixtures refitted on the first cut was measured earlier and dropped. The mask is closed (radius 2) and opened (radius 1) at working scale. MediaPipe MagicTouch v1 runs on the device as a prior in the same cut, weighted by 0.5 log odds and clamped between 0.02 and 0.98 (`contour/prior.ts`, `contour/limits.ts`). The color cut alone stood at 0.821 and 0.791; adding the model prior raised them to 0.888 and 0.848, with no boxes in either set. The model is Apache 2.0 (`applications/web/public/segmentation/magic_touch.tflite`, unchanged). The worker starts the model fetch with the first cut and never awaits it: in headless Chrome with the production build and CSP, the first outline answered 177 to 188 ms after the worker command both normally and with the model delayed 8 seconds or blocked with a 404. No key or frame leaves the device.

Self correction cuts again from the tracked ring (or from a doubtful box) on a steady frame, with the same model prior and a trimap band of 0.06 of the object side (at least 2 pixels). It scores the old and new rings with the edge share and model agreement and takes the new outline only when the score is higher by 0.02. The tuning set had 62 starting views and the held out set 64 (real, loose, shifted and tight boxes); all are in the table below, measured with `recut-eval.ts` on the saved masks.

| | tuning | held out |
| --- | --- | --- |
| mean IoU before recut | 0.845 | 0.822 |
| mean IoU after recut, margin 0.02 | 0.857 | 0.830 |
| recuts taken (of starting views) | 21 of 62 | 20 of 64 |
| better by more than 0.02 | 17 | 15 |
| worse by more than 0.02 | 1 | 2 |
| worst change | -0.04 | -0.05 |

Scoring without the model (edge share only, same 0.02 margin) gave 0.852 and 0.828: the model agreement is what makes the comparison useful. Before the model is ready a correction answers that it is pending: that does not count as an attempt and is asked again after a 1000 ms pause, not every 150 ms. A model that fails to load, errors or takes over 700 ms to read reports itself stopped; the client remembers that for the rest of the conversation, so corrections end, sampling stops and new workers run the color cut with no model. A first outline cut has a 1500 ms deadline. A first cut that late kills its worker, turns the model and corrections off for the rest of the conversation, and the following workers cut in color only and ask for no corrections. A correction has its own 5000 ms deadline: one that takes over 1500 ms is still applied if it wins, then ends corrections for the conversation; one that passes 5000 ms is dropped, its worker terminated and corrections end. A new outline asked while a correction has not started goes before it in the worker queue. The controller (`contour/controller.ts`, `contour/attempt.ts`) samples a 64 px wide gray view every 150 ms, asks after 600 ms steady, one request at a time, at most 3 counted attempts per mark, only after the view moves again between failed attempts, and stops once the mark is good, gone, the model stopped, or the camera or conversation ends. A new outline replaces the drawing under the same id, keeps its ink and lifetime, stores a new gray reference from the same frame so tracking registers again, and ignores late tracking answers from the old registration. The renderer eases from the old ring to the new one in 300 ms (`overlay/morph.ts`), resampling both to the same point count; reduced motion jumps. A doubtful box can take the same path (`correctBox`): it is cut again from the box and point with the model prior and scored against the box ring, and becomes an outline only when it wins by the same margin.

A cut is drawn as a box when there is no piece at the point, the main piece has under 75 percent of the mask area, the piece has under 15 percent of the box area, or it spans under 70 percent of the box width or height (`contour/doubt.ts`). The old edge check (`contour/support.ts`) was removed in 0eb8a7a: it had turned good held out outlines into boxes, and its own numbers did not justify it.

Earlier on 2026-12-23, on an 11 object subset and the first version of the cut, browser models were compared with the color cut. These are the numbers written before the current sets were completed; keep them separate from the 17 object tables above:

| method | mean IoU | time per object | download | license | needs |
| --- | --- | --- | --- | --- | --- |
| the box alone | 0.51 | none | 0 | | |
| color cut in TypeScript (`applications/web/src/contour`) | 0.65, 0.67 with the box fallback | median 70 ms, max 236 ms | 10 kB | ours | no change |
| EdgeTAM, fp16 encoder | 0.63 | 1.7 s | 44 MB | Apache 2.0 | `wasm-unsafe-eval` |
| MediaPipe MagicTouch v1, cropped to the box | 0.63 | 0.12 s | 18 MB | Apache 2.0 | `wasm-unsafe-eval` |
| MediaPipe MagicTouch v2, cropped to the box | 0.56 | 5.5 s | 45 MB, one file over 25 MiB | Apache 2.0 | `wasm-unsafe-eval` |
| SlimSAM 77, quantized, box as two points | 0.49 | 6 s | 27 MB | Apache 2.0 | `wasm-unsafe-eval` |

Not measured: EdgeSAM (its license does not allow commercial use) and SAM 2.1 tiny (encoder over the 25 MiB asset limit). The download for the chosen model and its runtime is: model `magic_touch.tflite` 6.23 MB raw (5.78 MB gzip -9); MediaPipe wasm runtime 11.15 MB raw (3.28 MB gzip -9, 3.33 MB in the Vite build); loader JS 322 kB raw (77 kB gzip); segmenter worker chunk 149 kB raw (45 kB gzip). None of these are precached by the service worker.

It is not good everywhere: on the earlier tool case subset the hammer and parts of the screwdriver and red pliers become a box because black tools on a black case have no color edge, and some outlines that pass are still wrong (a brass padlock takes in part of the dark background; fork tines merge). The drawn outline keeps the 8 smoothing passes and 3 px gap of `overlay/smooth.ts`.

Speed measured now on the same 12 core computer (Bun, saved model masks, so model inference and worker transfer are excluded): cut from a real box, cut with the model prior, and recut from a tracked ring with scoring, median and maximum in milliseconds:

| set | work | this computer | 25 percent CPU quota (4x) | 17 percent CPU quota (6x) |
| --- | --- | --- | --- | --- |
| tuning | cut, color | 83 / 344 | 319 / 1889 | 586 / 2707 |
| tuning | cut, color plus model | 69 / 177 | 311 / 1091 | 499 / 1604 |
| tuning | recut, color plus model | 180 / 277 | 800 / 1292 | 1199 / 1809 |
| held out | cut, color | 82 / 237 | 314 / 994 | 587 / 1402 |
| held out | cut, color plus model | 72 / 139 | 385 / 781 | 588 / 996 |
| held out | recut, color plus model | 173 / 247 | 793 / 1190 | 1203 / 1697 |

The 4x and 6x rows were taken under a Linux CPU quota with `systemd-run --user --scope -p CPUQuota=25%` and `CPUQuota=17%`, as before; Chrome's CPU throttling does not reach a worker. The 5000 ms correction deadline covers those slow recuts, while a first cut still has 1500 ms. A first cut that is late, failed or doubtful is drawn as a box; a correction that passes its deadline is dropped and leaves the mark as it was.

## Room mode on iPhone

Measured on 2026-12-23. Safari on iPhone has no WebXR. The 8th Wall engine binary 1.0.0 ([docs](https://8thwall.org/docs/engine/overview), [license](https://8thwall.org/docs/engine/license)) tracks the world in the page. Only its public API and what it does from outside were used: the files were not read.

| file | size | gzip | needed |
| --- | --- | --- | --- |
| `xr.js` | 1,036,695 B | 348,341 B | yes |
| `xr-slam.js` | 5,538,007 B | 1,861,458 B | yes |
| `xr-face.js` and `resources/` | over 17 MB together | | no |

Both needed files are under the 25 MiB asset limit. In headless Chrome under our content security policy:

- The only change the policy needs is `'wasm-unsafe-eval'` in `script-src`. Full `'unsafe-eval'` is not needed. The engine also tries to fetch its WebAssembly from `data:` URLs, which `connect-src` refuses; it works anyway, so `data:` is not allowed. It starts no workers.
- With every other host blocked, it requested nothing outside our origin.
- The engine opens the camera itself and there is no documented way to hand it a stream. It opens twice and stops the first, so one stream is live. The app takes that stream from `onCameraStatusChange` and uses it for the preview, the live session and captures. It asks for at least 640 px of width.
- World tracking needs motion events. Without them the pose did not follow a synthetic camera path. With synthetic events the error was 2 to 5 cm over a 1.7 m path in good runs and up to 26 cm in others.
- Main thread time was 6.5 to 12.4 ms per frame on a 12 core computer with a GPU.
- A covered camera reports limited tracking after about 2 s, holds the position and recovers about 1.5 s after.
- The engine's `hitTest` returns feature points with wrong depth. Over 81 placements on a flat table the drift on screen was 12 px median (75th percentile 43 px) with `hitTest` and 5 px (11 px) with a horizontal plane fitted to the world points near the target, which is what the app does.
- `scale: "absolute"` with calm movement never left LIMITED/INITIALIZING in 60 s. With shaken movement it became NORMAL after about 17 s and read 1.91 for a real camera height of 1.35 m, about 1.4 times too large.
- `scale: "responsive"` with the origin height set to the real camera height (1.35 m) read the camera height and motion at about 1.0 (motion ratio 1.00 to 1.05, floor at y = 0, table at y = 0.70 for 0.75 m). Units are meters in a room where the floor is visible. In the desk scene (camera 0.5 m over a 3 m table that fills the view, no floor visible) the engine took the table as ground at y = 0 and stretched units to 2.7 per meter. `absolute` there became NORMAL after about 17 s and read 0.66 m for 0.5 m above the table, about 1.3 times too large.
- The app now sets the responsive origin to 1.35 m and treats units as meters. When the placed surface is within 0.25 units of y = 0 and the view has no raised plane (fewer than 10 points above 35 percent of the camera height), it assumes a phone about 0.5 m over a table and multiplies by 1.35 / 0.5 = 2.7. The size error at placement, relative to the real size, is:

| scene | old rule (first surface at 0.6 m) | new rule |
| --- | --- | --- |
| room, camera 1.35 m over floor, table at 0.75 m, table 1.0 to 1.1 m away | 1.65 to 1.82 times too large (about +80 percent) | about 0 to 5 percent |
| desk, camera 0.5 m over table, 0.55 to 0.63 m away | 0.91 to 1.04 times (about -9 to +4 percent) | about 2.68 measured against 2.70 assumed (within 5 percent) |

The 60 cm assumption is gone. A placed object keeps its `widthInUnits` when the scene scale changes; only the `room` tool `resize` action changes it. `centimeters` is approximate and defaults to 15 cm when missing. The 0.5 m correction makes objects 2.7 times too large on a floor that is the only visible plane, which is the known limit of this rule.

The contact shadow in room screenshots comes from `applications/web/src/solid/node.ts` (`buildContactShadow`), called by `room/node.ts` through `buildSolidNode`; `room/` has no shadow code of its own.

In the whole app, with a simulated provider, a placed object stayed at the same screen position across four loops of the camera path (64 s), also with the camera covered for 6 s in each loop. None of this was run on a phone: tracking with real sensors and a real camera, frame rate, heat, the motion permission prompt and the true size of things are not measured.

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
- **2026-12-22**: Phones (coarse pointer) open the rear camera, computers the front one, and a rear camera is shown unmirrored. Facing comes from the track, then from the device label, then from the camera that was asked for. A switch replaces the track without reconnecting: the old stream and the session copy stop before the new one opens, every mark except diagrams is dropped, pointing answers that started on the old camera are discarded, a guided step is drawn again on the new camera, and a failed switch returns to the previous camera.
- **2026-12-22**: During a session no video leaves while the tab is hidden, while the camera track is muted, or after 120 seconds without user speech, a user transcript or a tool call; the camera stays on while Ovr speaks. Neither provider gives a speech started event, so a local level check on the microphone track resumes video at the first sound. It records nothing and ignores a muted microphone. The local preview stays and tapping the camera button also resumes. An ended camera track is reopened when the page is visible, unless it ended within 3 seconds of opening; a failed camera is tried again when the user comes back to the page. The screen is held awake with the Wake Lock API where it exists.
- **2026-12-22**: Below 640 px the header collapses into one settings button, and coarse pointers get targets of at least 44 px from `styles/global.css`.
- **2026-12-22**: Marks are clean thin lines, white by default, with seven optional ink colors, a quiet Umbra outline, no glow and no pulse. This replaces the Signal mark color.
- **2026-12-22**: One `sketch` call draws up to six things with one answer model request, as SVG path data in a 100 square viewBox, checked against a character whitelist before it reaches the canvas. Gemini tries `gemini-3.8-flash` with thinking `low` and falls back once to `gemini-3.5-flash-lite`, 15 seconds each ([thinking levels](https://aistudio.google.com/docs/thinking), read 2026-12-22). The browser lays the drawings out in a grid inside the visible frame.
- **2026-12-22**: Marks follow their object with 2D patch tracking in a same-origin module worker (`applications/web/src/tracking`), from the camera frame the pointing request saw. It runs while a session is active and the camera is on. A lost mark fades, never moves to an ambiguous match, and may be asked for again at most three times. Sketches never move, flat surfaces are not tracked, and marks last 30 seconds unless `keep` is set. Augmented reality and mobile are not built.
- **2026-12-22**: A diagram never goes through a second model. The `diagram` tool carries only boxes and links, and `applications/web/src/diagram` lays them out and paints them in screen space with no network request. A new diagram, or a new sketch without `at`, replaces the previous diagram and every sketch without `at`; a diagram stays until replaced or cleared and tracking ignores it. When a diagram cannot fit with 13 px text, it folds into up to three bands and then drops the details.
- **2026-12-22**: Diagrams use a `diagram` tool: the live model sends boxes and links, and the browser lays them out and draws them without a second model. The sketch model drew boxes without names and arrows that did not meet.
- **2026-12-22**: Common things are drawn from a library of 1,173 OpenMoji line drawings (CC BY-SA 4.0, credited in the README), found by the emoji the live model sends. No model request, no cost. `tools/pictures/build.ts` generates the file; it stays under the OpenMoji license.
- **2026-12-22**: Anything else goes to `gemini-helium` with thinking `low`. This replaces `gemini-3.8-flash`, which took 80 seconds or failed as overloaded in every measured attempt. Measured on a free key on this date: `gemini-helium` drew one thing in 2.1 to 3.5 seconds and six in 6.4 to 10.1 seconds, with the best strokes of the five setups compared; `gemini-3.5-flash-lite` took 1.1 to 3 seconds for one with clearly worse strokes. The fast model starts when the first one fails or after 8 seconds, and the first good answer wins. A Gemini request that answers 503 is sent once more after half a second.
- **2026-12-22**: A diagram takes an optional `placement`, the side of the screen where the user points. If that side is too narrow to show the detail of each box, it uses the whole screen.
- **2026-12-22**: A task runs on a pure state machine in `packages/shared/src/guide`. The live model starts any task with `start_task` (title, items, 2 to 12 steps) and moves with `next_step` (`next`, `back`, `repeat`, `stop`); the browser draws each step with the existing `overlay` and `sketch` paths. The task is held in memory, not stored: stopping, forgetting the key or changing provider or language clears it, and a failed or dropped session keeps it and draws the step again. `next` and `back` carry `from` so a retry cannot skip a step. A new session gets the task quoted as data in its instructions, and during a live session only the tool answer carries the step (`setResumeContext` keeps the latest one for an OpenAI reconnect). Gemini gets no text mid-session, because a Gemini `input` event is a user turn and `input_mode: "silent"` exists only at creation ([Live Interactions](https://aistudio.google.com/docs/live-api/live-interactions), read 2026-12-22).
- **2026-12-22**: The `outline` mark takes its contour from the same pointing request as the other marks, as 8 to 40 polygon points, not segmentation masks: "Image segmentation is not supported in Gemini 3.x" ([Gemini 3.5 notes](https://aistudio.google.com/docs/whats-new-gemini-3.5), read 2026-12-22), which covers `gemini-3.5-flash-lite`, and the pointing model is not switched without a measurement. OpenAI is asked for the same points. A contour that is missing, has too few or too many points, touches itself, is tiny, spans over 85 percent of the frame or does not surround the point of the same answer becomes a box. Tracking moves the whole polygon, anchored on its middle or, when that has no texture, between the middle and an edge. Contour quality, the extra latency and both providers with a real key are not measured.
- **2026-12-22**: Gemini and OpenAI are two equal choices and neither is the fallback of the other. This replaces the 2026-12-18 lines that call Gemini the free fallback of GPT-Live. Gemini stays preselected because it has a free tier.
- **2026-12-22**: Every pointing and drawing request asks the provider not to keep it: `store: false` in Gemini `generateContent` ([logs](https://aistudio.google.com/docs/logs-datasets)) and in OpenAI Responses ([data controls](https://developers.openai.com/api/docs/guides/your-data)). Abuse monitoring logs are kept by the providers anyway. The key screen says what each provider does with camera, voice and text.
- **2026-12-22**: The `object` tool shows 1 to 6 things in 3D. A ready model is picked by emoji from 48 CC0 Kenney models in `applications/web/public/models`; anything else is a JSON scene of simple solids (box, sphere, cylinder, cone, lathe, extruded path) from the answer model, validated by Zod with caps on count, points and size, and never executed as code. A failed scene becomes a sketch and the model is told why. `applications/web/src/solid` draws them with Three.js in one transparent canvas that is loaded on first use and disposed when nothing is left. Each object is anchored to an entry of the drawing store, so `clear`, picture replacement and 2D tracking apply without new code. The 3D chunk and the models are not precached by the service worker.
- **2026-12-22**: An `object` call loads and builds every solid before it answers or draws; what fails, has no drawable size or misses the 15 second deadline becomes a sketch with a reason, and a device without WebGL2 gets sketches only. Targets are located in parallel. The 3D canvas sits between the camera and the marks, redraws at 30 frames per second at most with a pixel ratio of at most 2, only on change under reduced motion, and is rebuilt after a lost WebGL context. Three.js ships in one chunk named `solids`, which the service worker skips by that name. The model picks `object` only when the user asks for 3D or the volume or another side matters, otherwise `sketch`; task steps use sketches.
- **2026-12-22**: `check_step` checks the current step on one fresh frame with the pointing model of the chosen provider (`packages/live/src/check`), one request with an 8 second deadline and no storage. The model only reports: code turns a missing or unreadable view, any failure and a confidence under 0.7 into `uncertain`, and only `pass` advances. A check is dropped when the step, the camera or the session changed or a newer check started. `next_step` still works after a failed check, because the user decides. A Gemini 503 is still retried once; a retry that ends after the deadline is dropped but billed. Accuracy, latency and both providers with a real key are not measured.
- **2026-12-22**: `read_photo` replaces the planned `read_manual`. It sends one camera frame of up to 1920 pixels wide, within the same 300 KB, to the answer model that reads best: `gemini-helium` with thinking `low` for Gemini and `gpt-6-luna` for OpenAI, the only one Ovr uses there. A first attempt that fails or cannot be parsed is sent once more, except after a rejected key, a rate limit or an OpenAI timeout, to `gemini-3.5-flash-lite` on Gemini, inside a 25 second deadline, with `store: false`. The answer becomes a `GuideSchema` guide and runs as any task. Parts and steps may carry `confidence: "low"`; such a step has no success condition. Code never cuts to fit: over 12 steps, 40 parts or 20 words per `say` starts nothing (prompts ask for about 8), with the reason. The choice of model for reading is not measured, and neither is accuracy: the 80 percent criterion of issue 20 needs real photos, hand written references and a key.
- **2026-12-22**: The `find` tool looks for 1 to 3 things on fresh frames with the pointing model of the chosen provider while the user pans (`applications/web/src/find`). A call answers within 10 seconds, so the live model can talk in between: a slow pan crosses a few views in that time and `check_step` already makes the model wait up to 12. It sends one request at a time, at most 6 per call, only for a new view, and after 3 empty calls tells the model to ask the user. A ring is drawn only where the thing is on the current frame and on screen, and a confidence under 0.7 is not a find. Spatial anchors are not built. Accuracy, latency, the change and blur thresholds and both providers with a real key are not measured.
- **2026-12-22**: `find` requests are bounded across calls, not only inside one: 1.2 seconds apart, at most 15 in a rolling 30 seconds, and the same still view again only after 5 seconds. A newer drawing or task tool ends a running search, `check_step` does not. A new search waits for the request in flight instead of aborting it, because an `AbortSignal` would cross `packages/live` and both providers and an aborted request could not report a rate limit. The shift of the whole view is estimated for things with no texture, and no ring is drawn when it is not reliable.
- **2026-12-22**: Memory is opt-in and stays on the device: one IndexedDB record (profile, 20 facts, task and step), written only while the switch is on, parsed with Zod and dropped when unreadable. The opt-in is the existence of the record, so there is no second flag. The task saved there is restored through the state machine, and a key typed after a restart no longer clears it. Stopping the session still clears the task, and so deletes it from storage. This replaces "the task is not stored".
- **2026-12-22**: With memory on, the stop button of the conversation keeps the task so it can be resumed at the same step; with memory off it clears it as before. `next_step` with `stop`, finishing, the delete button in the memory screen, forgetting the key and changing provider or language always clear it. Drawings go away when the conversation ends. This replaces "stopping the session still clears the task".
- **2026-12-22**: Memory fails visibly and keeps what it can: a record is read part by part, a newer version is never overwritten, requests have a 4 second deadline, startup waits 1 second, and a failed "Delete everything" erases nothing else and is retried at the next start. "Delete everything" ends the conversation through the key removal. Two tabs are last write wins, with no sync.
- **2026-12-22**: Every merge to `main` deploys to Cloudflare Workers on the free plan. This replaces the manual only deploy of issue #4. `deploy.yml` calls `check.yml` and publishes only from `main` if it passes, with the secrets of the GitHub environment `production`, then smoke tests the published address. There is no automatic rollback. The Worker is named `ovr`. Nobody deploys by hand, see [deploy.md](./deploy.md).
- **2026-12-22**: "Delete everything" succeeds where the browser has no IndexedDB or refuses it (`SecurityError`, `InvalidStateError`), since nothing can have been stored; a blocked deletion waits for the 4 second deadline. A provider or language change clears the task only when a session ran with the previous choice, so a stored task survives a choice made on the key screen. A memory that was on and cannot be read says so, and the switch is the retry. `remember` also rejects any key the app holds and card numbers, and says `storedOnDevice: false` when nothing was written.
- **2026-12-23**: A tracked mark is hidden once its patch has not matched for 500 ms and at least two frames, and fades in 200 ms. This replaces the count of three frames and the 420 ms fade, so the time no longer grows with the cost of a lost frame. Marks are 1.75 px and each marked object gets its own ink (`overlay/ink.ts`); the `overlay` tool takes an optional `color` per item, and a mark asked for again in a color replaces the earlier one and recolors the other marks of that object. The outline is resampled, smoothed and pushed 3 px out at render time (`overlay/smooth.ts`). An overlay answer that leaves something undrawn says why, in `error` when nothing was drawn and in `reason` otherwise.
- **2026-12-23**: Feedback is a public GitHub issue form (`.github/ISSUE_TEMPLATE/feedback.yml`). The app links to it from the settings and prefills only the provider and the app language in the address: never keys, transcripts or diagnostics. There is no feedback server or telemetry.
- **2026-12-23**: A `find` ring needs the sighting to be confirmed on the current frame against the movement of the whole view, or by a match with no rival anywhere in the frame. Something that moved while the camera did not is left unmarked, which is preferred over ringing a look-alike. The last frame sent is dropped 5 seconds after its request by a timer, the only time it is needed.
- **2026-12-23**: On the key screen the data and cost notes are a disclosure above the key field, so the main button fits a 375x667 phone. Its summary line is always visible and states the catch, including Gemini's age limit; the full notice is unchanged inside. This replaces showing the whole notice expanded.
- **2026-12-23**: An `outline` is cut on the device, in a web worker, from the box and point of the pointing request and the frame that request saw, with our own color cut and no model (see [Outlines cut on the device](#outlines-cut-on-the-device)). This replaces the polygon asked to the pointing model on 2026-12-22, which is no longer requested. No frame leaves the device or is stored. The worker loads on the first outline and is not precached. Cuts run one at a time and each outline has a 1000 ms deadline from its start; a late one is drawn as a box, its worker is terminated and the rest continue in a new one. The worker ends with the conversation and is not started again in a browser that cannot cut. A late, failed or doubtful cut (no piece at the point, under 75 percent in one piece, too small, spanning under 70 percent of the box, leaking to its limits, or a long stretch over no color edge) is drawn as a box. The overlay answer waits for the cut. It needs `OffscreenCanvas` 2D in a worker, iOS 16.4 ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/OffscreenCanvas), read 2026-12-23); without it the mark is a box. A real iPhone is not measured.
- **2026-12-23**: Room mode puts 3D objects in the room on phones with the 8th Wall engine binary 1.0.0. The maintainer accepted its license on 2026-12-23: the engine is used and served in its original form, never modified, decompiled or reverse engineered, its license ships next to it, and it is not the main value of a paid product. The license can be revoked. It sits behind the `RoomAdapter` interface in `applications/web/src/room`, and only `room/engine.ts` knows it, so WebXR or a native app can replace it. A Vite plugin copies it unmodified from the exact npm dependency into `dist/room/1.0.0/`; it is not committed, not precached and loaded only when room mode starts.
- **2026-12-23**: Room mode starts only from a tap on its button, shown on a touch device with motion sensors and WebGL2, because iOS asks for motion access only inside a tap. While it is on the engine owns the single camera stream, the rear camera, and there is no camera switch. Entering or leaving drops the marks on the camera as a camera switch does, and leaving removes the objects in the room. Turning the camera off, a failed engine or an ended track leaves room mode. The conversation is not reconnected.
- **2026-12-23**: In room mode only 3D objects stay in the room. Marks and sketches stay on 2D tracking. An object stands on a horizontal plane fitted to the engine's world points, at the named target or near the center of the view, with an optional size in centimeters and a contact shadow. A target point uses the camera pose of the frame the pointing model answered, carried from the capture; without a target the view at the call is used. The `room` tool moves, resizes or removes it.
- **2026-12-23**: Room mode sizes objects in meters. The engine runs in responsive mode with a 1.35 m origin height, which matches a phone held in the hand. When the placed surface is within 0.25 units of y = 0 and no raised plane exists (at least 10 world points above 35 percent of camera height), the only plane is treated as a table about 0.5 m away and the size is multiplied by 2.7. This replaces the 60 cm assumption that doubled sizes in the room. A placed object keeps its width when the scene changes, so it never jumps; `centimeters` is approximate and defaults to 15 cm, and `room` action `resize` takes a factor of 1.25 by default (greater than 1 for "más grande", less than 1 for "más chico"). While tracking is lost, room objects are hidden instead of drawn at the held pose.
- **2026-12-23**: Room mode stops the tracks of the stream received from the engine after `adapter.stop()` on leave and on every failure path, and ignores late stream, pose, tracking and failure events of a closed run. Leaving the screen or turning the camera off while the motion prompt is open cancels the entry. A motion permission answer other than `granted` gives the denied state; a throw or rejected request gives the failed state. The engine script is injected once, its `xrloaded` listener and timer are removed on every outcome, and failures are logged through the logger with `room.*` event names. The engine license is served unchanged once as `LICENSE.txt` (there is no NOTICE file in the package), and the settings credit is one short line that links to the license.
- **2026-12-23**: An `outline` is cut on the device in a web worker from the box and point of the pointing request and the frame that request saw, with our color cut plus MediaPipe MagicTouch v1 as a prior once its model is loaded (`public/segmentation/magic_touch.tflite`, Apache 2.0, 6.2 MB, runtime wasm 11.2 MB raw, not precached, needs `wasm-unsafe-eval`). No key and no frame leaves the device or is stored; the model fetch never blocks the first cut. A cut becomes a box only when no piece is at the point, the main piece is under 75 percent of the mask, the piece is under 15 percent of the box or its span is under 70 percent of the box width or height; the edge check is removed. After a steady view (600 ms, sampled every 150 ms at 64 px wide) the controller cuts again on the device from the tracked ring, or from a doubtful box, scores the old and new shapes with the model and replaces the outline only when the score wins by 0.02, one at a time, at most 3 attempts per mark, only after motion between failed attempts, and stops when good or when the mark, camera or conversation is gone. The new outline replaces the mark under the same id, keeps its ink and lifetime, eases from the old ring in 300 ms and jumps under reduced motion, stores a new gray reference from the same frame so tracking registers again, and ignores late tracking answers from the old registration. No provider request is added. Each cut has a 1500 ms deadline and the worker ends with the conversation. Needs `OffscreenCanvas` 2D in a worker (iOS 16.4). This replaces the 2026-12-23 decision that cut outlines with the color cut only and kept the edge check.
- **2026-12-23**: 3D shows any thing. The live model is told to build what was named, never to offer a list or a substitute, and no longer sees the ready models: the browser uses one only when the object name is exactly its noun and the user did not show the thing. The scene adds rounded boxes, capsules, tori, tubes and curves along points, beveled extrusions, grid, circle and mirror copies, `#rrggbb` colors and seven materials, in one flat strict schema that both providers accept; a bad piece is dropped alone. Caps: 48 pieces, 160 copies a piece, 320 copies and 30,000 triangles an object, pieces merged by color and material. Each object is its own request (20 s an attempt), shows when ready behind a quiet three dot sign, and `fromCamera` sends the current frame with the same capture and camera rules as pointing, `store: false`, nothing kept. The whole call has 32 seconds, a quarter of it kept for the sketch fallback. This replaces the 2026-12-22 lines on picking a ready model by emoji, on answering only when every solid is built and on the 15 second deadline. The scene request code loads on first use, and the main chunk goes from 191.89 to 193.29 kB gzip. Measured with `gemini-helium` thinking `low` on a free key, one request at a time, seconds including the one retry after a 503 where marked `*`, output tokens without thinking / thinking:

| object | seconds | pieces | output / thinking tokens | verdict |
| --- | --- | --- | --- | --- |
| computer keyboard | 14.6* | 14 | 1985 / 1338 | very good |
| cordless drill | 14.9 | 13 | 1450 / 1172 | very good |
| chair | 8.6 | 10 | 1353 / 1088 | very good |
| bicycle | 14.5 | 18 | 2442 / 1261 | very good |
| coffee machine | 24.1* | 15 | 1663 / 1120 | very good |
| over-ear headphones | 10.8 | 11 | 1481 / 1333 | very good, band has a small spur |
| desk lamp | 13.5* | 9 | 1018 / 1272 | very good |
| backpack | 8.3 | 9 | 1246 / 922 | good |
| scissors | 10.9 | 10 | 1102 / 1424 | good |
| houseplant in a pot | 14.6 | 9 | 1469 / 1883 | very good |
| bookshelf with books | 17.8 | 22 | 3206 / 1679 | very good |
| screw with its wall plug | 23.1* | 9 | 1152 / 1497 | recognizable, the plug reads as a toy |
| teapot, from a public domain photo | 14.3 | 12 | 1665 / 1730 (prompt 1080 image) | colors and gold trim copied, body too tall |

A second photo request got a 429 and the run stopped there, so no other model was compared, and the live voice model was not tried. With the real instructions and tools, the text model `gemini-3.5-flash-lite` answered three open requests in Spanish (something in 3D, a motorcycle, a drill) by calling `object` at once, with no list and no substitute. The prompt line about proportions from a picture was changed after the teapot and not measured. OpenAI was not run.
- **2026-12-23**: The `object` call answers before the objects are built, so the voice does not wait: after 3 seconds at most it returns what is shown and the names still being built, and those appear by themselves. This replaces the 2026-12-23 lines that give the whole call 32 seconds. The 32 seconds, a quarter of them for the sketch fallback, now run for each object from the moment its own request can start. At most 2 scene requests run at once in the app. A rate limit stops the scene and sketch requests the call has not sent and its reason is reported. An object that fails after the answer, sketch included, removes its dots and says so in the caption, in the user's language. Asking for something that is still being built does not send a second request. A clear, a stopped session, a forgotten key, a provider change or a camera switch stop the requests not yet sent; one already sent is not aborted. Only the first object marked `fromCamera` gets the frame. A piece with no drawable geometry is dropped alone, and the largest pieces take the triangle and copy budgets first.
- **2026-12-23**: Main was merged into room mode (be73725). Room mode follows the asynchronous object flow: each object gets its room spot from the view at the start of the call, or from its target using the camera pose of the frame the pointing model answered, reserves a placeholder with the three dots and its size, and settles there even if the phone moved. If no surface is found it tries once more when ready. When a thing then ends on screen because no surface was found, a caption in Spanish or English asks the user to point at a table or the floor and ask again; when the surface is already missing at the early answer and the thing is ready, the answer keeps `noSurface` for the model. The early answer reports `inRoom` and `buildingInRoom`, and `room` move, resize and remove work on a thing still being built. If room mode turns off while it is built or the build falls back to a sketch, it appears on screen. A failed engine download can be retried on the next tap (never two scripts at once), and starting a new motion permission entry clears the previous failure so its dismiss timer cannot cancel the new entry. The engine connection chain (connection, camera, browser, engine, loader, binding, reality) and the `room` tool, including the room path of `object`, load behind dynamic imports; motion and entry keep `DeviceMotionEvent.requestPermission` synchronous inside the tap, and a failed chunk gives the failed state and retries on the next tap. The main chunk is 201.16 kB gzip (main be73725 was 195.85 kB).
- **2026-12-23**: A place found for a mark by the whole frame search is used only when other patches of the same mark match at a plausible pose; a cluster with a single usable patch keeps the translation-only rule. Otherwise the mark counts as not found, hides after 500 ms and may come back. A correction has a 5000 ms deadline against 1500 ms for a first cut: a first cut that late turns the model and corrections off for the conversation and new workers cut in color only; a correction over 1500 ms is still used if it wins and ends corrections; before the model is ready a correction is pending, does not count and asks again after a 1000 ms pause, and a model that fails or is dropped ends corrections and sampling for the conversation; new outlines go before queued corrections. This replaces the earlier 2026-12-23 line that gave every cut 1500 ms and the implicit acceptance of any unrivalled whole frame match.
