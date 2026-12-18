# The Ovr agent

How Ovr itself thinks and acts during a session: the live session, its tools, the guide as a state machine, its voice and its memory. Read it before touching anything under `applications/web/src/session`, `applications/web/src/marks` or `applications/edge`.

This file is about the product agent. The rules for coding agents working on this repository live in [`.agents/AGENTS.md`](../.agents/AGENTS.md).

## The flow of one question

1. The user presses the microphone. In that same moment the browser takes a good quality frame and opens the live session with a short lived token from the edge.
2. While the user talks, the browser sends that frame to the edge, which asks the pointing model for every visible object and its point. This is the scene index: when the question ends, the point is often already there.
3. The live model listens to the audio and receives video at one frame per second. It answers by voice and calls tools when it needs them.
4. When it calls `mark`, the browser takes a fresh high resolution frame, the edge returns the point, and the browser draws the mark and tracks it on every frame.
5. Tools do not block the voice. Ovr keeps talking while the mark is computed.

## Tools

The rule: tools that touch the screen run in the browser, tools that touch the outside world run on the edge.

| tool | runs in | what it does |
| --- | --- | --- |
| `mark(objects)` | edge, then browser | Points at one or more objects and draws a mark on each. Returns the mark ids |
| `next_step()` | browser | Moves the guide forward and marks what the new step needs |
| `check_step()` | edge | Compares a fresh frame with the success condition of the current step. Returns yes or no, with a point as evidence |
| `read_manual(image)` | edge | Turns a photo of a manual page into guide steps |
| `search_web(query)` | edge | Looks up a recipe or a procedure. Check first whether search is available inside the live model we choose |
| `remember(fact)` | browser | Saves something about the task, such as "you are on step 6" |

Tool names in the code are English. What the user hears is in their language.

## The guide is a state machine

Every guide is versioned JSON: steps, the parts and hardware of each step, the success condition and the common errors. The agent never improvises the order.

- It moves to the next step only when `check_step` passes.
- When it sees a common error, it stops the user and marks the problem in the error color.
- When two parts look alike and confidence is low, it asks.

This is the part general assistants do not do, and the part a brand pays for.

## Voice: SOUL.md

`applications/edge/src/soul/SOUL.md` defines how Ovr talks and behaves. It is ours, not the user's: versioned in the repository and covered by evals before it changes. From step 1 of the plan, the edge sends it as the system instruction when it opens a session.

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
