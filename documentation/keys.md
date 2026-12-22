# Own key and hosting

Approved on 2026-12-18. It replaces the earlier decisions that Ovr runs on its own keys and that the real key lives only in the Worker.

## Intent

Ovr is open source and early. Each person brings their own model API key, so the project pays nothing per session and needs no accounts, limits or budget code.

## Approaches

| approach | what it is | gains | costs |
| --- | --- | --- | --- |
| A. Own key, Gemini first | A static web app. The browser talks to Gemini with the user's key | No server, no bill, no extra hop, smallest code | No GPT-Live at first |
| B. Own key, both engines | A plus one relay function for GPT-Live that forwards the key and stores nothing | OpenAI quality from the start | Users must trust the relay with their key |
| C. Project keys | Rejected initial proposal: Worker, tokens, invite code, minutes budget | Nothing for the user to set up | The maintainer pays for every session |

Chosen: A for both providers. The browser calls Gemini and OpenAI directly with the user's key; the Worker only serves static files. The live session interface of issue 8 keeps both providers behind one interface.

## Direct browser calls

- GPT-Live starts with `POST /v1/live/sessions`, and OpenAI says to keep the project key on a trusted server: https://developers.openai.com/api/docs/guides/voice-webrtc?api=live (read 2026-12-18). Whether a browser could call it directly was not verified then.
- The preflight of `api.openai.com/v1/live/sessions`, `/v1/responses` and `generativelanguage.googleapis.com` allows any origin (checked 2026-12-22). Gemini errors are readable from the browser. OpenAI's 401 for a wrong key carries no allow-origin header, so the browser cannot read it and the app shows a generic connection message that names the key, the credit and the connection.
- Whether a browser can read OpenAI's successful answer needs a session with a real key. If it cannot, GPT-Live needs approach B: a relay on the Worker that forwards the key and stores nothing.
- Gemini Live accepts a WebSocket from the browser. Short lived tokens exist to protect a developer's key from the people using an app: https://ai.google.dev/gemini-api/docs/live-api/ephemeral-tokens (read 2026-12-18). Here the key belongs to the person at the keyboard.
- Gemini's free tier uses the content to improve Google's products. The app must say so before the first session.

## Rules for the key

- Kept in memory by default. "Remember on this device" is an explicit choice that uses `localStorage`, with a delete button.
- Both keys are never logged, never put in the app's own URL, and sent only to their provider: the Gemini key to Google and the OpenAI key to OpenAI. Both calls come directly from the browser; there is no relay.
- A strict Content Security Policy and no third party scripts, because any injected script could read the key. `connect-src` allows the Gemini endpoints and `https://api.openai.com`.
- The setup screen tells the user to create a key used only for Ovr and to set a spending limit on it.

## Hosting

Chosen: Cloudflare Workers. Static files are free and unlimited, the free plan allows 100,000 requests per day, and the Worker serves the built PWA. See [deploy.md](./deploy.md).

## What changes

| issue | change |
| --- | --- |
| #4 deploy | Kept, without Worker secrets |
| #5 spike | Uses the tester's own keys |
| #6 session endpoint | Not built; only needed if a real OpenAI session fails on CORS |
| #7 limits and invite code | Not needed for the BYOK prototype; update the issue separately |
| #8 live adapter | Both providers behind one interface, plus a key screen |
| #15 pointing endpoint | Becomes a browser module that calls the model with the user's key |
| #27, #28 cost and twenty users | Shrink to privacy wording and feedback |

`applications/edge` only serves the app static files. Guides, drawing, tracking and the test sets do not change.

## Order

1. Key screen and key storage, with tests.
2. Live adapter with Gemini and OpenAI, then microphone, camera and session screen (issues 8 to 11).
3. Pointing from the browser and the overlay tool (issues 14 to 16). Preflight is verified; test a full call with a real key.
4. Guides and step checks (issues 19 to 22).

## Open questions

- Is a key screen acceptable for the 20 person test, knowing that most people do not have an API key.
