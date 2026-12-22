# Memory

Shared memory for every agent working on this repository. Read it at the start of a task, add to it before you finish.

How to write here:

- One dated line per fact, newest at the bottom of its section: `- 2026-12-18: ...`.
- Only what the next agent needs and cannot find in `documentation/`.
- No secrets, tokens, keys, personal data or private conversations.
- When a line becomes a rule, move it to `documentation/` and delete it here.
- Keep this file under 300 lines. Merge or delete stale lines instead of appending forever.

## State

- 2026-12-18: Wave one is merged on `chore/integrate-first-wave`: rename, branding, deploy, guide schema and machine, pointing test tooling, research. Next is step 1 with the user's own Gemini key, see `documentation/keys.md`.

## Learned

- 2026-12-18: Provider rule: see the locked decisions. Guides for GPT-Live: Read the [OpenAI overview](https://developers.openai.com/api/docs/guides/live), [WebRTC](https://developers.openai.com/api/docs/guides/voice-webrtc?api=live), [cost](https://developers.openai.com/api/docs/guides/voice-latency-cost?api=live) and [delegation](https://developers.openai.com/api/docs/guides/live-delegation) guides. SOUL.md follows the [prompting guide](https://developers.openai.com/api/docs/guides/live-prompting).
- 2026-12-18: Gemini: `gemini-live-1` runs on Live Interactions and `BidiGenerateContent`; `gemini-4-live` stays on `BidiGenerateContent`. Read the `gemini-live-api-dev` skill before writing Gemini code.
- 2026-12-18: `@google/genai` defaults to `v1` since 3.0. Live features need `apiVersion: "v1beta"` or they return 404.
- 2026-12-18: The key module is `applications/web/src/key`. It keeps one key per provider in memory, stores a key in `localStorage` only after explicit opt-in, and forgets both from memory and storage in one action. Root shows `@/key/screen` without a key and `@/key/forget` adds the forget button. CSP lives in `applications/web/public/_headers`.
- 2026-12-18: `bunfig.toml` refuses packages published less than seven days ago. If an install fails on a fresh version, pin the previous one.
- 2026-12-18: Provider entry points are `createLiveSession({ provider, apiKey, ... })` from `@ovr/live/session/factory` and `findPoints({ provider, fetch, ... })` from `@ovr/live/point/point`. Gemini and OpenAI live and pointing code live in their packages; `SOUL.md` lives in `packages/live/src/session/SOUL.md` and is imported through `@ovr/live/session/soul`.
- 2026-12-19: Local diagnostics: open the app with `?debug=1` to enable `@ovr/observability` logs (`[gemini]`, `[overlay]`, `[point]` prefixes), the bounded local buffer and JSONL export/copy in the header. Without the flag, logging is a no-op and no transcript or tool text is retained. Redaction lives in `packages/observability/src/redact.ts`; secrets passed to the logger are redacted too. No remote sink is wired.
- 2026-12-20: Overlay freeform drawing: the tool accepts an optional `shapes` list in 0 to 1000 coordinates (path, circle, line, text and ready-made composites) with schema caps in `overlay/figures/schema.ts`; renderers use the Umbra outline, Signal/Corona/Error palette and draw-on motion. Freeform-only calls skip camera capture and pointing. Verified with fakes and unit tests only, not in a real browser.

## Open

- 2026-12-20: Both live providers and both pointing fetches were tested only with fakes, not against the real Gemini or OpenAI APIs. In particular, whether OpenAI accepts the browser `POST /v1/live/sessions` call without CORS problems is unverified; a stateless Worker relay is the fallback.
- 2026-12-18: Measure the real live session length before building session resumption. The first plan said about two minutes.
- 2026-12-19: Overlay failures reach the model as `{ error }` with the real reason (`overlay/failure.ts`). Malformed Live `function_call` events get an error result instead of being dropped. Pointing requests time out after 15 seconds. Labels match ignoring articles and case (`point/label.ts`). Not verified against real Gemini: whether the live model retries after a tool error.
- 2026-12-18: The pointing model is not chosen yet. Free pointing candidates are `gemini-3.5-flash-lite` and `gemini-3.1-flash-lite`, to compare on the step 2 test set. The claim that Robotics-ER is no longer listed is unverified: the pricing page lists `gemini-robotics-er-2-preview`.
