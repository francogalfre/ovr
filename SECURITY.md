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

- Each user brings their own model key. It stays in the browser and is sent only to Google for Gemini or to OpenAI for OpenAI. There is no relay.
- Camera video and audio go to the chosen provider during a session.
- On the Gemini free tier, Google uses content to improve its products and people may review it ([Gemini terms](https://aistudio.google.com/docs/terms)).

Each provider's terms and how we protect these are described in [documentation/security.md](./documentation/security.md).
