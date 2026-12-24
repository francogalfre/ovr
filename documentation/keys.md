# Own key and hosting

Approved on 2026-12-18 and updated on 2026-12-22. It replaces the earlier decisions that Ovr runs on its own keys and that the real key lives only in the Worker.

## Intent

Ovr is open source and early. Each person brings their own model API key, so the project pays nothing per session and needs no accounts, limits or budget code.

## Approaches

The options weighed on 2026-12-18.

| approach | what it is | gains | costs |
| --- | --- | --- | --- |
| A. Own key, Gemini first | A static web app. The browser talks to Gemini with the user's key | No server, no bill, no extra hop, smallest code | No GPT-Live at first |
| B. Own key, both engines | A plus one relay function for GPT-Live that forwards the key and stores nothing | OpenAI quality from the start | Users must trust the relay with their key |
| C. Project keys | Rejected initial proposal: Worker, tokens, invite code, minutes budget | Nothing for the user to set up | The maintainer pays for every session |

Chosen: A for both providers. The browser calls Gemini and OpenAI directly with the user's key; the Worker only serves static files. The live session interface of issue 8 keeps both providers behind one interface.

## Direct browser calls

- GPT-Live starts with `POST /v1/live/sessions`, and OpenAI says to keep the project key on a trusted server: https://developers.openai.com/api/docs/guides/voice-webrtc?api=live (read 2026-12-18). Whether a browser could call it directly was not verified then.
- The preflight of `api.openai.com/v1/live/sessions`, `/v1/responses` and `generativelanguage.googleapis.com` allows any origin (checked 2026-12-22). Gemini errors are readable from the browser. OpenAI's 401 for a wrong key carries no allow-origin header (checked again 2026-12-24 with `sk-invalid` on both endpoints), so the browser cannot read it and the app says OpenAI refused the connection, usually because the key is wrong or revoked.
- Whether a browser can read OpenAI's successful answer needs a session with a real key. If it cannot, GPT-Live needs approach B: a relay on the Worker that forwards the key and stores nothing.
- Gemini Live accepts a WebSocket from the browser. Short lived tokens exist to protect a developer's key from the people using an app: https://ai.google.dev/gemini-api/docs/live-api/ephemeral-tokens (read 2026-12-18). Here the key belongs to the person at the keyboard.
- Gemini's free tier uses the content to improve Google's products. Home always shows the catch of the chosen provider and one tap opens the full notice before the first session, see [security.md](./security.md#notice-before-the-first-session).

## Rules for the key

- Kept in memory by default. "Recordar en este dispositivo" or "Remember on this device" is an explicit checkbox, off by default, that appears once the user has typed something and uses `localStorage`; "Olvidar claves" or "Forget keys" in the options sheet removes it. "Delete everything" on the memory screen also removes it. A key held in memory or storage skips the field on home and shows "Empezar" or "Start" with a small "Cambiar clave" or "Change key" under it.
- The key is never part of the memory record, and `remember` rejects text shaped like one.
- Both keys are never logged, never put in the app's own URL, and sent only to their provider: the Gemini key to Google and the OpenAI key to OpenAI. Both calls come directly from the browser; there is no relay.
- A strict Content Security Policy and no third party scripts, because any injected script could read the key. `connect-src` allows the Gemini endpoints and `https://api.openai.com`.
- The data and cost notice in the options sheet tells the user to create a key used only for Ovr and to set a spending limit on it.
- "Empezar" or "Start" saves the key, opens the camera screen and starts the live session in the same tap. Camera and microphone permission, audio unlock and the prepared stream start inside that tap so iOS keeps the user gesture. If the session cannot start, the error stays on the camera screen and closing it returns home to try again.

## Hosting

Chosen: Cloudflare Workers. Static files are free and unlimited, the free plan allows 100,000 requests per day, and the Worker serves the built PWA. See [deploy.md](./deploy.md).

## Built and open

Built: the home screen, the options sheet and key storage, both providers behind one live interface, pointing and sketching from the browser. `applications/edge` only serves the app's static files.

Open:

- A full OpenAI session with a real key is not verified.
- Guides from a manual are not built.
- Is a home screen that asks for a key acceptable for the 20 person test, knowing that most people do not have an API key.

What a session costs is in [costs.md](./costs.md).
