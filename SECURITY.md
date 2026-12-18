# Security policy

Ovr handles a live camera and microphone, so we take reports seriously.

## Reporting a vulnerability

Report it privately through [GitHub private vulnerability reporting](https://github.com/francogalfre/ovr/security/advisories/new). Do not open a public issue.

Include what you found, how to reproduce it and what an attacker could do with it. We answer within seven days and keep you updated until it is fixed.

## Scope

- The web app in `applications/web` and the Worker in `applications/edge`.
- Anything that could leak a user's model key, a camera frame or audio.
- The repository's workflows and dependencies.

## Privacy

- Each user brings their own model key. Gemini sends it from the browser to Google. A future GPT-Live relay forwards the key to OpenAI once and never logs or stores it.
- Camera video and audio go to Google during a session, and to OpenAI with GPT-Live.
- On the Gemini free tier, Google uses content to improve its products ([Gemini pricing](https://aistudio.google.com/docs/pricing)).

How we protect these is described in [documentation/security.md](./documentation/security.md).
