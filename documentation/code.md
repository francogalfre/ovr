# Code style

These rules apply to every line of TypeScript, CSS and config in this repository. Oxlint and the anti-slop plugin enforce some of them; review enforces the rest. Lint passing is the floor, not the ceiling.

The goal: a stranger can read Ovr in an afternoon. Long explicit names, small functions with one job, types separated from behavior, no cleverness.

## Language

- Code, identifiers, documentation, logs and commit messages are in English. What the user hears and reads in the app follows their language.
- Never use the em dash character, anywhere. Use a comma, a colon, parentheses or two sentences.

## Files and folders

- **Every file and folder name is one lowercase word.** No hyphens, no underscores, no camelCase. Division happens through folders: `camera/stream.ts`, not `cameraStream.ts`.
- Exceptions are names a tool mandates: `package.json`, `tsconfig.json`, `vite.config.ts`, `wrangler.jsonc`, `index.html`, `README.md`, `SKILL.md`, `SOUL.md`, `AGENTS.md`, `CLAUDE.md`, `MEMORY.md`.
- **300 lines per file, maximum. Aim for under 150.** Lefthook rejects longer files. When a file grows, split it into a folder of one-word modules.
- **One concept per module.** `stream.ts` exports the stream functions and their private helpers, nothing else.
- **Organize by feature, then by role.** A feature is a folder. Inside it:
  - `schema.ts`: the feature's types and Zod schemas. No behavior beyond validation.
  - one-word constant modules such as `limits.ts` or `colors.ts`: named constants.
  - one module per behavior, named after what it does: `stream.ts`, `draw.ts`, `track.ts`.
  - one module per component, named after what it shows: `preview.tsx`, `ring.tsx`.
- Behavior modules never declare types, and schema modules never perform I/O.

## Functions

- **One function does one thing.** If describing it needs "and", split it.
- **Short.** Aim for under 20 lines of body, never over 40.
- **One collaborator per function.** A function talks to at most one external thing (the camera, the Worker, a model). Orchestration functions call other functions and touch nothing directly.
- **A module wraps at most one external library.**
- Collaborators are passed in, never imported as globals. A function that needs the camera receives a `MediaDevices`-shaped dependency, so tests pass a fake through the same interface.
- Parameters are typed by a named type, never an inline object literal.
- Early returns over nested conditionals. Maximum two levels of nesting.
- Explicit return types on every exported function. Top-level functions use the `function` keyword.

## Spacing

Code needs air. Inside a function, one blank line separates each logical step: after a guard clause, around `try` and `catch`, between steps and before the final `return`. Lines of one step stay together. Oxfmt does not add these blank lines, write them by hand.

```ts
export async function startCameraStream(request: CameraStreamRequest): Promise<MediaStream> {
  ensureCameraIsAvailable(request.mediaDevices);

  const constraints = buildCameraConstraints(request.facing);

  return request.mediaDevices.getUserMedia(constraints);
}
```

## Naming

- **Every name says exactly what the thing is or does.** `timeToFirstWordInMilliseconds`, not `latency`. `isTrackingLost`, not `lost`.
- **Long names beat short names.** No penalty for 40 characters, a real penalty for a name that needs a lookup.
- **No abbreviations.** `configuration`, not `config`. `element`, not `el`. `error`, not `err` or `e`. `response`, not `res`. Allowed: `id`, `url`, `api`, `ai`, `json`, `html`, `css`, `jpeg`, `pwa`, `fps`.
- **No filler words**: `data`, `info`, `item`, `temp`, `value`, `result`, `object`, `helper`, `util`, `manager`, `handler`, `stuff`, `thing`.
- **Booleans read as questions**: `isSessionActive`, `hasCameraPermission`, `shouldShowIndicator`.
- **Functions start with a verb.** Boolean functions start with `is`, `has`, `can` or `should`.
- **Numbers carry their unit**: `timeoutInMilliseconds`, `frameWidthInPixels`.
- `camelCase` for functions and variables, `PascalCase` for types and components, `SCREAMING_SNAKE_CASE` for module constants.

## Comments

**No comments in code**, except a short header comment at the top of a file when the file cannot be understood without it. No line comments, no block comments, no JSDoc, no TODO, no `oxlint-disable`, no `@ts-ignore`, no `@ts-expect-error`. If a line seems to need a comment, the fix is a better name, a smaller function or a named constant.

Vendored code (`tools/`, `.agents/skills/`) is third party and exempt.

## Imports

- **No relative imports.** Use the package name (`@ovr/configuration`) or the app alias (`@/camera/stream`), never `./` or `../`.
- Groups, one blank line between them: built-ins, external packages, workspace packages, own app. `import type` for types.
- Named exports only. Default exports only where a tool demands one (`vite.config.ts`, the Worker entry).
- No barrel files and no re-exports for convenience.

## Types

- **Strict.** No `any`, no type assertions (`as`, `!`, angle brackets), only `as const`.
- Parse external data at the boundary with Zod: model answers, request bodies, environment variables, anything from `fetch`. Then let types carry it.
- No `typeof` checks in the middle of the code to guess what a value is.

## React

- Function components, one per file, named after what they show.
- The React Compiler handles memoization. No `useMemo`, `useCallback` or `memo` unless a measurement says so.
- Effects only for real synchronization with something outside React (the camera, the session). Never to derive state.
- Styling with Tailwind classes and the theme tokens from [design.md](./design.md). No inline hex colors.

## Anti-slop

Rejected on sight:

- Defensive code with nothing to defend against, fallbacks that hide a missing value.
- Empty or swallowing `catch` blocks.
- Premature abstraction: no generic helper for one caller. Extract on the third duplicate.
- Dead code, unused parameters, "just in case" branches.
- Magic values. Any number or string with meaning is a named constant.
- `console.log`. Logs go through a named logger with an event name.
- Placeholder implementations, hardcoded fake data, `throw new Error("not implemented")`. Build the real thing or do not add it.
- **Module mocking.** No `mock.module`. Pass a fake through the real interface.

## Tests

- `bun test`. Tests live in `tests/` next to `src/` and mirror it: `src/camera/stream.ts` is tested by `tests/camera/stream.test.ts`. The `.test` suffix is the one exception to one word per file, because Bun only discovers files named that way.
- Test names describe the behavior: `rejects when the browser has no camera`.
- No network in tests. Model answers come from recorded fixtures.
