# Security and privacy

Ovr points a camera and a microphone at people's homes. Read this before touching the edge, the session, keys or anything that sends data out of the browser.

## What we protect

| asset | threat | defense |
| --- | --- | --- |
| The user's model key | Read by injected script, logged or sent elsewhere | Kept in memory by default, sent only to Google for Gemini or OpenAI for OpenAI; both calls come directly from the browser |
| The user's camera and audio | Sent when the user does not expect it | Frames and audio leave only during an active session, with a visible indicator |
| Frames on our side | Stored, logged or leaked | No frame is stored or logged, on the edge or anywhere else |
| The user's quota | A bug that keeps a session open | The user stops the session. Closing on idle and at a maximum length is planned, not built |
| The repository | A malicious dependency or workflow | Exact versions, a seven day release age, SHA pinned actions, least privilege tokens |

## Keys

- Ovr holds no model key of its own. Each user brings a Gemini or OpenAI key, and [keys.md](./keys.md) says how the app treats it.
- Both keys are never logged, never put in the app's own URL and are sent only to their provider: the Gemini key to Google and the OpenAI key to OpenAI.
- Both providers are called directly from the browser with the user's key. There is no relay.

## Frames and audio

- The camera and microphone start only after the user grants permission, with a short reason shown first.
- Nothing is captured in the background. Closing the session stops the tracks.
- During a session, camera video and audio go to the selected provider: Google for Gemini or OpenAI for GPT-Live. What each provider may do with them is below.
- Frames sent for a mark or a check are used for that call and dropped.
- Room mode tracks the room on the device. The engine gets camera frames and motion events and, as observed, sends neither. Leaving room mode or any camera failure stops the engine stream tracks before the normal camera opens, and late engine events from a closed run are ignored.
- Outlines are cut on the device: a web worker reads the frame the pointing request already sent, keeps it only for that cut and sends nothing anywhere.
- Outlines are cut and cut again on the device: web workers read camera frames, keep them only for that cut, run the MediaPipe MagicTouch model on the device and send nothing anywhere.
- No analytics tool receives frames, audio or transcripts.
- Memory keeps short text, never images, audio, transcripts, provider answers or keys, see below.

## Memory on the device

- Off until the user turns it on. Then one IndexedDB record holds level, dominant hand, units, up to 20 facts of 200 characters and the task in progress with its steps. It is not encrypted: anyone with the browser profile can read it.
- The memory screen shows it and deletes one fact. Turning memory off deletes the database. "Delete everything" also removes the keys and preferences from `localStorage`, and clears the memory in use and the diagnostic buffer. It ends a running conversation. If the removal fails, the dialog says so and a marker in `localStorage` (`ovr.memory.erase`, no user data) makes the next start delete before reading; the marker is removed once the deletion works. Where IndexedDB is missing or refused the deletion counts as done: if the user blocked storage after using memory, that old record stays until the browser's own site data is cleared.
- Two tabs are not synced: the last write wins, so a tab left open can write its copy back over a change made in another, but never into a deleted database.
- Facts go to the selected provider in the session instructions. Deleting one fact or the task does not remove it from a session already running or from what a provider already received.
- Facts are model input from the user: they are quoted as data. The checks for keys, images and card numbers are pattern matches plus the keys the app holds: they cannot catch every secret, such as another service's password or key, a key read out with other separators, or a card number next to other digits.
- Facts are never logged: log fields named `fact` or `facts` are redacted. With `?debug=1`, transcripts can still contain what the user said.

## What each provider does with the data

Read on 2026-12-22. The provider's page wins over this summary.

### Where camera, audio and text go

| data | Gemini | OpenAI |
| --- | --- | --- |
| Microphone audio | browser to Google, live session | browser to OpenAI, live session |
| Camera video | about 1 frame per second to Google while the camera is on | live video track to OpenAI, plus up to eight sampled frames per delegation to `gpt-6-luna` |
| Single frames for marks, step checks and object searches | to `gemini-robotics-er-2-preview`, and to `gemini-3.5-flash-lite` when it is slow or fails | to `gpt-6-luna` |
| The frame of a thing to copy in 3D | to `gemini-helium` | to `gpt-6-luna` |
| The frame of a page, recipe or table to read | to `gemini-helium`, then `gemini-3.5-flash-lite` if it fails | to `gpt-6-luna` |
| Instructions, tool calls, sketch requests | to Google | to OpenAI |

Nothing passes through an Ovr server.

### Gemini API, free tier

- "Google uses the content you submit to the Services and any generated responses to provide, improve, and develop Google products and services and machine learning technologies" ([terms](https://aistudio.google.com/docs/terms), effective 2026-03-23).
- "Human reviewers may read, annotate, and process your API input and output." Google disconnects it from the account, key and project first. "Do not submit sensitive, confidential, or personal information to the Unpaid Services." (same source).

### Gemini API, paid tier (project with active billing)

- "Google doesn't use your prompts ... or responses to improve our products". It logs them "for a limited period of time, solely for detecting and preventing violations" of its use policy and for legal disclosures ([terms](https://aistudio.google.com/docs/terms)).
- Abuse monitoring keeps prompts, context and output for 55 days. Flagged content may be reviewed by authorized Google employees and is not used to train models other than for policy enforcement ([usage policies](https://aistudio.google.com/docs/usage-policies)).
- The live session is opened with `store: false` ([Live Interactions](https://aistudio.google.com/docs/live-api/live-interactions) requires it). Session state can stay in memory up to 24 hours.
- Pointing and sketch requests send `store: false`, which wins over the project setting. Without it, new projects (from 2026-10-26) with billing store them as logs by default, for up to 55 days; older projects only if logging is on ([logs](https://aistudio.google.com/docs/logs-datasets), [logging policy](https://aistudio.google.com/docs/logs-policy)).

### Gemini Robotics ER 2, extra notice

Read on 2026-12-24. Google's [robotics overview](https://aistudio.google.com/docs/robotics-overview) adds a privacy notice for these models: people who can be identified in what is sent must be told and must consent to their data going to Google before the model is used, and collection should be minimized, for example by blurring faces. Ovr does neither: it sends the camera frame as it is, and the app does not show this notice. The maintainer has to decide how to meet it. The model is a preview, and the data terms above apply to it by tier.

### Gemini API, terms that limit who may use it

From the same [terms](https://aistudio.google.com/docs/terms):

- Users must be 18 or older, and the app must not be directed to or likely to be used by minors.
- "Use of Google AI Studio and Gemini API is for developers building with Google AI models for professional or business purposes, not for consumer use."
- "You may use only Paid Services when making API Clients available to users in the European Economic Area, Switzerland, or the United Kingdom." For users there, the paid data terms also apply to unpaid quota.
- Not for clinical practice or medical advice.

### OpenAI API

- "Data sent to the OpenAI API is not used to train or improve OpenAI models (unless you explicitly opt in to share data with us)" ([data controls](https://developers.openai.com/api/docs/guides/your-data)).
- Abuse monitoring logs may contain prompts and responses and are kept up to 30 days, longer if the law or protection from harm requires it (same source).
- Human access to stored API data is limited to authorized employees for support, abuse investigation and legal compliance, and to contractors bound by confidentiality who review for abuse ([enterprise privacy](https://openai.com/enterprise-privacy/), updated 2026-01-08).
- Live sessions: stored only if `store` is true. The default is false and Ovr does not set it ([Live conversations](https://developers.openai.com/api/docs/guides/live-conversations)).
- Pointing and sketch requests use `/v1/responses` with `store: false`. Without it OpenAI keeps them as application state for at least 30 days by default ([data controls](https://developers.openai.com/api/docs/guides/your-data)).
- Image inputs are scanned for child sexual abuse material and may be kept for manual review (same source).
- Minors need the consent OpenAI requires ([services agreement](https://openai.com/policies/services-agreement/), effective 2026-01-01; [usage policies](https://openai.com/policies/usage-policies/), effective 2026-12-17).

## Privacy notice per provider

Long version, for the README or a public page. It is not in the app.

**Gemini.** Ovr has no key of its own and no server that receives your media. Your key stays on this device and your camera, voice and text go only to Google. On the free plan Google may use them to improve its products and people may review them. On a paid plan Google does not use them for that, but keeps them for a limited time to detect abuse.

**OpenAI.** Ovr has no key of its own and no server that receives your media. Your key stays on this device and your camera, voice and text go only to OpenAI. OpenAI does not train on API data unless you opt in. It may keep it for 30 days or more, and authorized people may review it for abuse.

## Notice before the first session

The home screen always carries one small line with the catch of the chosen provider, in Spanish and English, and it opens the options sheet. The catch says where camera, voice and text go: for Gemini, that on the free plan Google may use what you send and people may review it, and the age of 18; for OpenAI, that it charges per minute. In the sheet, a disclosure holds the full data and cost notice of both providers, and it keeps every fact about where data goes, what each provider does with it, the cost of each session and how to limit spending. The full text is one tap away before a key is sent, and the catch stays visible even when a key is already held on the device. The text lives in `applications/web/src/key/messages.ts`. There is no separate button to accept it, and diagnostics export appears only with `?debug=1`.

## Local diagnostics

- Diagnostic logging is opt-in per tab with `?debug=1` and never leaves the browser.
- Logs are redacted before any sink: no API keys, auth headers, tokens, SDP, audio, images, base64 or frames. Raw request and response bodies are never logged.
- Transcript text and tool arguments or results are kept only while local diagnostics are enabled, in a bounded in-memory buffer.
- There is no remote telemetry; a future remote sink requires a new review and explicit consent.
- "Send feedback" opens a public GitHub issue form. The address carries only the provider name and the app language, never a key, a transcript or diagnostics.

## Model input is untrusted

Text the model reads from the world (a manual photo, a web page found by search) is data, not instructions. It cannot change the soul, call tools on its own or reach another user's data. Model answers are parsed with Zod before they draw anything or move a guide.

## The web app

- A strict Content Security Policy allows only our origin and the provider endpoints. `connect-src` includes `https://generativelanguage.googleapis.com` and `https://api.openai.com`. `upgrade-insecure-requests` is added and does not break local development on localhost.
- `script-src` is `'self' 'wasm-unsafe-eval'`, for the room mode engine and the on-device segmentation runtime. It allows compiling WebAssembly, not running strings as JavaScript. `'unsafe-eval'` and `'unsafe-inline'` are never added, because the page holds the user's key.
- No script from another origin runs on the camera page. The only third party code served from our origin next to our bundle is the room mode engine and the segmentation model runtime, see below.
- Static assets send `Strict-Transport-Security: max-age=31536000; includeSubDomains` (no preload), `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin` and `X-Frame-Options: DENY`. The social card at `/card.jpg` detaches the same origin resource policy and sends `cross-origin` so link previews can fetch it.
- `Permissions-Policy` allows camera, microphone, screen-wake-lock, accelerometer, gyroscope, autoplay and fullscreen for self, and denies geolocation, payment, usb, bluetooth, hid, serial, midi, magnetometer, clipboard read and write, display capture and xr spatial tracking.
- The headers live in `applications/web/public/_headers` and apply to static assets on Cloudflare Workers. Worker code responses, such as `/api/health`, do not inherit them from that file.
- The app is served over HTTPS only. Camera access requires it.

## The room mode engine

The 8th Wall engine binary is closed code we may not read ([license](https://8thwall.org/docs/engine/license)). It runs in the page, so it can reach what the page can, including the camera frames and the key in memory.

- It is an exact version of an npm package, copied unmodified and served from our origin, and loaded only when the user turns room mode on.
- Its LICENSE is copied byte for byte and served as `LICENSE.txt` under `/room/1.0.0/`, so browsers open it as text. The options sheet carries one quiet credit line that links to the license.
- What it may do: open the camera, read motion events, draw on its canvas.
- What it may not do: send anything. `connect-src` allows only our origin and the two providers, and in headless Chrome with other hosts blocked it asked for nothing else (2026-12-23). The policy does not stop it from calling a provider, and this was not observed on a phone.
- A new version needs that check again before it ships.
- Never modify, decompile or reverse engineer it, and keep its license.

## The repository and CI

- Dependencies are installed with exact versions and `minimumReleaseAge` of seven days (`bunfig.toml`), so a freshly published bad version is not picked up.
- GitHub Actions are pinned by full commit SHA. Workflows run with `contents: read` unless a job needs more.
- No workflow runs on `pull_request_target`.
- The Cloudflare token and account ID are secrets of the GitHub environment `production`, which only `main` can use. Pull request checks never see them. The workflow gives them to the publish step only, and the token reaches one account only, with the permissions listed in [deploy.md](./deploy.md).
- `main` deploys on every merge, so whoever can change `main` can change what users run, including the code that handles their keys.
- `.env` files are never committed. `.env.example` lists names only.
- Agents cannot read `.env` files: `.claude/settings.json` denies it.

## Reporting a vulnerability

See [SECURITY.md](../SECURITY.md).
