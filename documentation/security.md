# Security and privacy

Ovr points a camera and a microphone at people's homes. Read this before touching the edge, the session, tokens, workflows or anything that sends data out of the browser.

## What we protect

| asset | threat | defense |
| --- | --- | --- |
| The OpenAI API key and Gemini fallback key | Copied from the browser and used on our bill | Both keys live only in the Worker as secrets. The browser never receives the OpenAI key; Gemini fallback tokens are short lived and scoped |
| The user's camera and audio | Sent when the user does not expect it | Frames and audio leave only during an active session, with a visible indicator |
| Frames on our side | Stored, logged or leaked | No frame is stored or logged, on the edge or anywhere else |
| Our usage budget | One user or a script draining it | Limits per user and per token on the edge |
| The repository | A malicious dependency or workflow | Exact versions, a seven day release age, SHA pinned actions, least privilege tokens |

## Keys and tokens

- The OpenAI key is a Wrangler secret on the Worker. It never appears in `applications/web`, in a `VITE_` variable, in a log or in a commit.
- For GPT-Live-1.2 the browser makes a WebRTC SDP offer and the Worker exchanges it with `POST /v1/live/sessions` using the OpenAI key. The browser only receives the SDP answer.
- The Gemini fallback key is a Wrangler secret on the Worker. The Worker issues a token that is scoped to one fallback session, expires in minutes and allows only the model and settings we chose.
- The Worker checks who asks before it creates a session or issues a token, and limits how many sessions, tokens and pointing calls each user gets.
- The browser calls the pointing model only through the Worker.

## Frames and audio

- The camera and microphone start only after the user grants permission, with a short reason shown first.
- Nothing is captured in the background. Closing the session stops the tracks.
- During a session, camera video and audio go to OpenAI over WebRTC. On the Gemini free fallback they go to Google; Google uses free tier content to improve its products ([Gemini pricing](https://aistudio.google.com/docs/pricing)).
- Frames sent for a mark or a check are used for that call and dropped.
- No analytics tool receives frames, audio or transcripts.
- Memory keeps short text descriptions, never images.

## Model input is untrusted

Text the model reads from the world (a manual photo, a web page found by search) is data, not instructions. It cannot change the soul, call tools on its own or reach another user's data. Model answers are parsed with Zod before they draw anything or move a guide.

## The web app

- A strict Content Security Policy allows only our origin, the Worker, the OpenAI endpoints and the Gemini endpoints.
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
