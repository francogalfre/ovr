# @ovr/copilot

How Ovr works, without React components, so every app can reuse it.

## Folders

- `src/session`: the conversation: controller, events, state
- `src/tools`: what runs when the model calls a tool
- `src/find, guide`: searching for things and the current task
- `src/memory, key, preference`: what stays on the device
- `src/audio, debug`: microphone, sound and local diagnostics

## Read first

- `src/session/controller.ts`: the life of a conversation.
- `src/tools/dispatch.ts`: every tool call starts here.
- `src/tools/schema.ts`: what an app must give the tools.

## May import

`@ovr/contracts`, `observability`, `shared`, `live`, `drawing` and `vision`. Never an application.
