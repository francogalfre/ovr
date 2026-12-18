# Memory

Shared memory for every agent working on this repository. Read it at the start of a task, add to it before you finish.

How to write here:

- One dated line per fact, newest at the bottom of its section: `- 2026-12-18: ...`.
- Only what the next agent needs and cannot find in `documentation/`.
- No secrets, tokens, keys, personal data or private conversations.
- When a line becomes a rule, move it to `documentation/` and delete it here.
- Keep this file under 300 lines. Merge or delete stale lines instead of appending forever.

## State

- 2026-12-18: Step 0 of `documentation/plan.md` is done on `chore/scaffold-repository`. Next is step 1, the PWA that sees and talks.

## Learned

- 2026-12-18: The Gemini Live API has two paths that are different code: Live Interactions (WebRTC, interaction-scoped tokens, paid `gemini-live-1`) and `BidiGenerateContent` (WebSocket, constrained ephemeral tokens, free `gemini-4-live`). Read the `gemini-live-api-dev` skill before choosing.
- 2026-12-18: `@google/genai` defaults to `v1` since 3.0. Live features need `apiVersion: "v1beta"` or they return 404.
- 2026-12-18: `bunfig.toml` refuses packages published less than seven days ago. If an install fails on a fresh version, pin the previous one.

## Open

- 2026-12-18: Measure the real live session length before building session resumption. The first plan said about two minutes, the current documentation says much longer.
- 2026-12-18: The pointing model is not chosen yet. Gemini Robotics-ER is the first candidate, to compare on the step 2 test set.
