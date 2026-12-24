# @ovr/web

The PWA. It keeps only what belongs to a browser app and wires the packages together.

## Folders

- `src/application`: entry component, home, options and feedback
- `src/camera`: opening, switching and capturing the camera
- `src/drawing`: puts 3D and hands on the page
- `src/session`: the camera screen and its wiring
- `src/room`: room mode with the 8th Wall engine
- `src/offline`: service worker and offline notice
- `public`: models, pictures, icons and headers

## Read first

- `src/main.tsx`, then `src/application/root.tsx`.
- `src/session/browser.ts`: what the conversation is given.

## May import

any package except `@ovr/gemini` and `@ovr/openai`. Never another application.
