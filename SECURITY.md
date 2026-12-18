# Security policy

Ovr handles a live camera and microphone, so we take reports seriously.

## Reporting a vulnerability

Report it privately through [GitHub private vulnerability reporting](https://github.com/francogalfre/ovr/security/advisories/new). Do not open a public issue.

Include what you found, how to reproduce it and what an attacker could do with it. We answer within seven days and keep you updated until it is fixed.

## Scope

- The web app in `applications/web` and the Worker in `applications/edge`.
- Anything that could leak the Gemini API key, a session token, a camera frame or audio.
- The repository's workflows and dependencies.

How we protect these is described in [documentation/security.md](./documentation/security.md).
