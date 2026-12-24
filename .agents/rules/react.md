---
description: React and browser rules for the web app
paths:
  - "applications/web/**"
  - "packages/drawing/**"
  - "packages/ui/**"
---

# React

Full rules: `documentation/code.md` and `documentation/design.md`.

- One function component per file, named after what it shows.
- The React Compiler memoizes. No `useMemo`, `useCallback` or `memo` without a measurement.
- Effects only to sync with the outside world: the camera, the microphone, the live session. Always stop tracks and close sessions in the cleanup.
- Browser APIs (`navigator.mediaDevices`, `AudioContext`, canvas) are reached through a small module that receives them as a parameter, so tests pass fakes.
- Styling with Tailwind and the theme tokens in `packages/ui/src/styles/global.css`. No hex values in components.
- Ink colors are only for marks and drawings on the camera.
- No project-owned model key is bundled in `applications/web`. A user's key is supplied at runtime and kept in browser memory by default. `VITE_` variables are public.
