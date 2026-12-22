# The Ovr agent

How Ovr itself thinks and acts during a session: the live session, its tools, the guide as a state machine, its voice and its memory. Read it before touching anything under `applications/web/src/session`, `applications/web/src/overlay`, `packages/shared`, `packages/gemini` or `packages/openai`.

This file is about the product agent. The rules for coding agents working on this repository live in [`.agents/AGENTS.md`](../.agents/AGENTS.md).

## The flow of one question

1. The user presses the microphone. In that same moment the browser takes a good quality frame and opens the live session with the selected provider, Gemini or OpenAI, directly with the user's own key.
2. While the user talks, the browser sends that frame to the pointing model directly. This is the scene index: when the question ends, the point is often already there.
3. The live model listens to the audio and receives video at one frame per second. It answers by voice and calls tools when it needs them.
4. When it calls `overlay`, the browser takes a fresh high resolution frame, asks the pointing model for the point, and draws the mark and tracks it on every frame.
5. Tools do not block the voice. Ovr keeps talking while the mark is computed.

## Tools

In version 1, every tool runs in the browser. Tool names in the code are English. What the user hears is in their language.

| tool | what it does |
| --- | --- |
| `overlay` | Draws on objects the camera sees: ring, arrow, box and label items, plus free geometry shapes |
| `sketch` | Draws up to six things from ideas as line drawings: ready ones by emoji, the rest with one answer model request |
| `object` | Shows up to six things in 3D: ready models by emoji, the rest built from simple solids by one answer model request, with a sketch as fallback; on screen, on a spot or above a thing the camera sees |
| `diagram` | Draws boxes and arrows with names, laid out by the browser |
| `clear` | Erases marks |

Planned, not built: `next_step`, `check_step`, `read_manual`, `remember`.

## The guide is a state machine

Every guide is versioned JSON: steps, the parts and hardware of each step, the success condition and the common errors. The agent never improvises the order.

- It moves to the next step only when `check_step` passes.
- When it sees a common error, it stops the user and marks the problem in the error color.
- When two parts look alike and confidence is low, it asks.

This is the part general assistants do not do, and the part a brand pays for.

## Voice: SOUL.md

One identity serves both providers. `packages/shared/src/soul/SOUL.md` defines how Ovr talks and behaves. It is ours, not the user's: versioned in the repository and covered by evals before it changes. Instruction builders in `packages/shared/src/soul` send it to each provider; skills live in `packages/shared/src/skills`.

- Gemini (`gemini-live-1`) runs everything in one live model with `SOUL.md` plus skills.
- GPT-Live 1.2 (`gpt-live-1.2`) is the voice and delegates tool work to a Responses model (`gpt-6-luna`): the voice gets `SOUL.md` plus `delegation.md`, and the backend gets `backend.md` plus skills.

The short version:

- Talk like a friend who knows how to do it and has busy hands.
- Three to eight words per sentence, friendly imperative, always pointing.
- "Ese no. El de al lado." "Girá hasta que haga clic." "Listo. Paso 4."
- Never paragraphs, never "great question", never guess without saying so.

The user only adjusts preferences: language, level, dominant hand, units.

## Memory

- **User memory**: tools they own, experience level, where they left each guide. Local first, on the device. Optional encrypted sync comes with accounts.
- **Session memory**: short descriptions of objects seen during the session ("the screwdriver was on the table a minute ago"), never photos.
- **Spatial memory**: comes with native anchors, out of scope for version 1.

## Evals

From the first mark on, every change to pointing, the soul or a tool is measured:

- A fixed set of real photos with the correct point marked by hand. Metric: share of marks that land on the right part.
- Time to first word and time to mark, median and p95.
- A set of deliberately wrong steps. Metric: share the check rejects.

Evals live next to the code they measure and run with `bun test`. They never call a paid model in CI.
