# Security and privacy

Ovr points a camera and a microphone at people's homes. Read this before touching the edge, the session, keys or anything that sends data out of the browser.

## What we protect

| asset | threat | defense |
| --- | --- | --- |
| The user's model key | Read by injected script, logged or sent elsewhere | Kept in memory by default, sent only to Google for Gemini or OpenAI for OpenAI; both calls come directly from the browser |
| The user's camera and audio | Sent when the user does not expect it | Frames and audio leave only during an active session, with a visible indicator |
| Frames on our side | Stored, logged or leaked | No frame is stored or logged, on the edge or anywhere else |
| The user's quota | A bug that keeps a session open | The session closes on idle and at a maximum length |
| The repository | A malicious dependency or workflow | Exact versions, a seven day release age, SHA pinned actions, least privilege tokens |

## Keys

- Ovr holds no model key of its own. Each user brings a Gemini or OpenAI key, and [keys.md](./keys.md) says how the app treats it.
- Both keys are never logged, never put in the app's own URL and are sent only to their provider: the Gemini key to Google and the OpenAI key to OpenAI.
- Both providers are called directly from the browser with the user's key. There is no relay.

## Frames and audio

- The camera and microphone start only after the user grants permission, with a short reason shown first.
- Nothing is captured in the background. Closing the session stops the tracks.
- During a session, camera video and audio go to the selected provider: Google for Gemini or OpenAI for GPT-Live. On the free tier Google uses free tier content to improve its products ([Gemini pricing](https://aistudio.google.com/docs/pricing)).
- Frames sent for a mark or a check are used for that call and dropped.
- No analytics tool receives frames, audio or transcripts.
- Memory keeps short text descriptions, never images.

## Local diagnostics

- Diagnostic logging is opt-in per tab with `?debug=1` and never leaves the browser.
- Logs are redacted before any sink: no API keys, auth headers, tokens, SDP, audio, images, base64 or frames. Raw request and response bodies are never logged.
- Transcript text and tool arguments or results are kept only while local diagnostics are enabled, in a bounded in-memory buffer.
- There is no remote telemetry; a future remote sink requires a new review and explicit consent.

## Model input is untrusted

Text the model reads from the world (a manual photo, a web page found by search) is data, not instructions. It cannot change the soul, call tools on its own or reach another user's data. Model answers are parsed with Zod before they draw anything or move a guide.

## The web app

- A strict Content Security Policy allows only our origin and the provider endpoints. `connect-src` includes `https://generativelanguage.googleapis.com` and `https://api.openai.com`.
- No third party scripts on the camera page.
- The app is served over HTTPS only. Camera access requires it.

## The repository and CI

- Dependencies are installed with exact versions and `minimumReleaseAge` of seven days (`bunfig.toml`), so a freshly published bad version is not picked up.
- GitHub Actions are pinned by full commit SHA. Workflows run with `contents: read` unless a job needs more.
- No workflow runs on `pull_request_target`.
- `.env` files are never committed. `.env.example` lists names only.
- Agents cannot read `.env` files: `.claude/settings.json` denies it.

## Reporting a vulnerability

See [SECURITY.md](../SECURITY.md).
