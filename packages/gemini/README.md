# @ovr/gemini

The Gemini provider: live session and model requests, with `fetch` and WebRTC, no SDK. Organized by role.

## Folders

- `src/controllers`: run the live session
- `src/services`: HTTP calls to the provider
- `src/tools`: turn Ovr tools into the provider shape
- `src/events`: parse and dispatch what the provider sends
- `src/peer`: WebRTC
- `src/video`: the camera frames sent to the model

## Read first

- `src/controllers/session.ts`: the live session.
- Apps never import this package: they use `@ovr/live`.

## May import

`@ovr/contracts`, `@ovr/observability` and Zod.
