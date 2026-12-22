# Memory

Shared memory for every agent working on this repository. Read it at the start of a task, add to it before you finish.

How to write here:

- One dated line per fact, newest at the bottom of its section: `- 2026-12-18: ...`.
- Only what the next agent needs and cannot find in `documentation/`.
- No secrets, tokens, keys, personal data or private conversations.
- When a line becomes a rule, move it to `documentation/` and delete it here.
- Keep this file under 300 lines. Merge or delete stale lines instead of appending forever.

## State

- 2026-12-22: `main` has both live providers, clean white drawings, sketches and 2D tracking. A real Gemini session worked for the maintainer (voice, smileys, pointing); a real OpenAI session is still unverified.

## Learned

- 2026-12-18: Provider rule: see the locked decisions. Guides for GPT-Live: Read the [OpenAI overview](https://developers.openai.com/api/docs/guides/live), [WebRTC](https://developers.openai.com/api/docs/guides/voice-webrtc?api=live), [cost](https://developers.openai.com/api/docs/guides/voice-latency-cost?api=live) and [delegation](https://developers.openai.com/api/docs/guides/live-delegation) guides. SOUL.md follows the [prompting guide](https://developers.openai.com/api/docs/guides/live-prompting).
- 2026-12-18: Gemini: `gemini-live-1` runs on Live Interactions and `BidiGenerateContent`; `gemini-4-live` stays on `BidiGenerateContent`. Read the `gemini-live-api-dev` skill before writing Gemini code.
- 2026-12-18: The key module is `applications/web/src/key`. It keeps one key per provider in memory, stores a key in `localStorage` only after explicit opt-in, and forgets both from memory and storage in one action. Root shows `@/key/screen` without a key and `@/key/forget` adds the forget button. CSP lives in `applications/web/public/_headers`.
- 2026-12-18: `bunfig.toml` refuses packages published less than seven days ago. If an install fails on a fresh version, pin the previous one.
- 2026-12-18: Provider entry points are `createLiveSession({ provider, apiKey, ... })` from `@ovr/live/session/factory` and `findPoints({ provider, fetch, ... })` from `@ovr/live/point/point`. Gemini and OpenAI live and pointing code live in their packages; `SOUL.md` lives in `packages/shared/src/soul/SOUL.md` and instruction builders in `packages/shared/src/soul`.
- 2026-12-19: Local diagnostics: open the app with `?debug=1` to enable `@ovr/observability` logs (`[gemini]`, `[overlay]`, `[point]` prefixes), the bounded local buffer and JSONL export/copy in the header. Without the flag, logging is a no-op and no transcript or tool text is retained. Redaction lives in `packages/observability/src/redact.ts`; secrets passed to the logger are redacted too. No remote sink is wired.
- 2026-12-20: Overlay freeform drawing: the tool accepts an optional `shapes` list in 0 to 1000 coordinates (path, circle, line, text and ready-made composites) with schema caps in `packages/contracts/src/overlay/figures.ts`; renderers use the Umbra outline, Signal/Corona/Error palette and draw-on motion. Freeform-only calls skip camera capture and pointing. Verified in Chrome with a simulated OpenAI peer (fake camera, loopback WebRTC), not with a real model.
- 2026-12-22: To test a session without keys, drive Chrome with fake media flags and replace `window.fetch` with a loopback `RTCPeerConnection` that answers as the provider. It covers tools, drawings, camera toggling, reconnect and close for both providers; it says nothing about real model quality or latency.
- 2026-12-22: Gemini reports an invalid key with HTTP 400 and reason `API_KEY_INVALID`, not 401.
- 2026-12-22: The web service worker source is `applications/web/src/offline/service.ts`; the plugin in `src/offline/plugin.ts` fills `dist/sw.js` with the real shell asset list and a hash version. Registration is production only and the offline copy lives in `src/offline/messages.ts`.
- 2026-12-22: Sketches are SVG paths, one answer request per call, `detailed` then `fast` (`AnswerRequest.quality`). Canvas tests pass `createFakePath` since Bun has no `Path2D`. The look was checked in Chrome with strokes written by hand; the quality of what a real model draws is not verified.
- 2026-12-22: In a real Gemini session the live model chose `diagram` and `sketch` with `emoji` and inks on its own; tools answered in 26 ms or less. Speech recognition heard "RAG" as "RAC" and drew an EGR engine diagram first. In the exported diagnostics, `sketch.partial` and `sketch.rescue` show when the drawing model failed or was slow. `gemini-helium` may move or be renamed: a 404 shows up as `sketch.rescue`.
- 2026-12-22: To check tracking without keys, feed Chrome a panning video with `--use-file-for-fake-video-capture=<file>.mjpeg` and compare the marks canvas with a colored object in the video. In dev and in the production build under its CSP, marks stayed about 5 px from the object. With the CPU saturated they lagged up to 57 px and recovered, so measure on a real phone before raising the frame size.
- 2026-12-22: The `outline` mark was checked in headless Chrome with a contour computed by the fake model. No real model has been watched returning contours; if marks often arrive as boxes, check the contour rules in `packages/live/src/point/outline.ts`.
- 2026-12-22: `diagram` layout is computed at render time and cached per diagram and screen size (`applications/web/src/diagram`). Checked by eye in headless Chrome. Eight detailed boxes on a 390 px wide screen lose their detail text.
- 2026-12-22: Cost figures and provider terms are in `documentation/costs.md` and `security.md`. Gemini Live re-bills the whole context each turn, and Gemini terms restrict consumer use, minors and unpaid use in the EEA, Switzerland and the UK. The maintainer has not decided how the app handles that.
- 2026-12-22: Google's `generateContent` accepts a top level `store` without the SDK: with an invalid key, `store` gets `API_KEY_INVALID` and an invented field gets `Unknown name`. That trick checks any request field without a real key.
- 2026-12-22: Tasks: `applications/web/src/tools/task.ts` and `step.ts`. Step drawings are the ones whose id starts with `step-`. Gemini `addContext` sends an `input` turn, which may make the model speak: do not use it for silent context.
- 2026-12-22: `check_step` is `applications/web/src/tools/check.ts` and `packages/live/src/check`. Its error marks start with `step-check-`, so moving a step removes them. A check is dropped by comparing `taskStore.beginCheck()`, the session, the camera generation and `video.srcObject`.
- 2026-12-22: `object` (3D) lives in `applications/web/src/solid`, each object anchored to a drawing store entry. Checked in headless Chrome with a simulated Gemini and hand written scenes: what a real model builds from pieces or picks by emoji is unverified, and no frame rate was measured on a phone. The 3D chunk (682 kB, 174 kB gzip) is loaded on first use and not precached.
- 2026-12-22: `read_photo` is `applications/web/src/tools/photo.ts` and `packages/live/src/photo`. Checked in headless Chrome with a simulated OpenAI peer at 1280x800 and 390x844: a fake camera from a `.y4m` of a page, the request carried a 1920x1080 frame. `toMatchObject` with `expect.stringContaining` in Bun rewrites the received object, so do not use it on a shared constant.

- 2026-12-22: Memory is `applications/web/src/memory`, schema in `packages/contracts/src/memory`. `MEMORY_MIGRATIONS` is empty: version 1 is the first. Tests use `fake-indexeddb`. `database.load` and `update` never create the database (the upgrade is aborted), so nothing is left after deletion, even from a second tab.
- 2026-12-22: The stored task schema must accept everything a running task can hold: photo tasks carry `confidence` and up to 40 items of 100 characters (`MAXIMUM_PHOTO_*` in `packages/contracts/src/guide/limits.ts`). Zod strips unknown keys, so add new `TaskStep` fields to `packages/contracts/src/memory/schema.ts` too.

## Open

- 2026-12-22: Memory and `remember` were checked only in headless Chrome with a simulated Gemini: whether real models call `remember`, obey the never-health rule and announce it is unverified, as is IndexedDB on Safari or a phone.
- 2026-12-22: `read_photo` is not tried with a real model or a real photo: accuracy (issue 20 asks 80 percent on a real set), latency, whether `gemini-helium` reads well, whether models keep about 8 words per step and whether the live model asks before replacing a task are unmeasured. The worst case is 25 seconds of reading plus 4 of drawing.
- 2026-12-22: `check_step` is not tried with a real model: accuracy, latency, whether the live model calls it, and the 0.7 confidence and dark or blank frame thresholds are unmeasured. The worst case on a pass is about 12 seconds (8 of check, 4 drawing the next step); whether either live model waits that long is unknown.
- 2026-12-22: Phone web support (rear camera, switch, idle pause, wake lock, ended track, audio unlock) is checked only in emulated headless Chrome (`--use-fake-device-for-media-stream=device-count=2`), never on an iPhone or Android. Fake cameras report no `facingMode`. The second fake camera (`fake_device_1`) is always black: use `device-count=3`. The voice level threshold in `audio/limits.ts` was not tuned on a real microphone, and on iOS the meter depends on the AudioContext resumed by the tap.
- 2026-12-22: Changing language or provider in the middle of a task clears the task, but the live session keeps talking with its old instructions, and an OpenAI reconnect in that session still sends the old step.
- 2026-12-22: Tracking is wired (`session/tracking.ts`) but not tried with a real camera: thresholds in `tracking/limits.ts` were tuned on synthetic frames only. It follows translation, not scale or rotation. Turning the camera off removes unkept ring, arrow, box and label marks.
- 2026-12-22: `start_task` and `next_step` are not tried with a real model: whether it calls them, and advances only when the user says so, is unverified.
- 2026-12-22: Needs a manual session with a real OpenAI key; CORS preflight is verified, a full session is not. OpenAI's 401 for a well formed but wrong key (`sk-...`) has no allow-origin header, so Chrome reports it as a CORS block; that alone does not mean a valid key fails. Test CORS in a real browser with a well formed key: `Bearer invalid` gets a different, readable 401.
- 2026-12-18: Measure the real live session length before building session resumption. The first plan said about two minutes.
- 2026-12-19: Overlay failures reach the model as `{ error }` with the real reason (`applications/web/src/overlay/failure.ts`). Malformed Live `function_call` events get an error result instead of being dropped. Pointing requests time out after 15 seconds. Labels match ignoring articles and case (`packages/live/src/point/label.ts`). Not verified against real Gemini: whether the live model retries after a tool error.
