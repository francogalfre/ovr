# The Ovr agent

How Ovr itself thinks and acts during a session: the live session, its tools, the guide as a state machine, its voice and its memory. Read it before touching anything under `applications/web/src/session`, `packages/copilot`, `packages/drawing`, `packages/vision`, `packages/shared`, `packages/gemini` or `packages/openai`.

This file is about the product agent. The rules for coding agents working on this repository live in [`.agents/AGENTS.md`](../.agents/AGENTS.md).

## The flow of one question

1. The user presses the microphone. The browser opens the live session with the selected provider, Gemini or OpenAI, directly with the user's own key.
2. The live model listens to the audio and receives the camera video (Gemini gets about one frame per second). It answers by voice and calls tools when it needs them.
3. When it calls `overlay`, the browser takes a fresh high resolution frame, asks the pointing model for the point, and draws the mark and tracks it on every frame.
4. Before a tool that looks at the camera, Ovr says two or three words. `overlay` answers within 3 seconds: what is not located yet comes back as `stillLooking` and appears by itself, unless the screen was cleared, the camera changed, the conversation stopped or a newer call marked the same thing. A late miss shows a short notice. The model never says a thing is marked until a result says it was drawn.
5. A pointing request to Gemini that is slow (2.5 s) or fails is sent once more, never after a rejected key or a rate limit.
6. A connection that fails to start for the network, a 5xx or an unreadable answer is tried once more after 700 ms, with no message.

## Tools

In version 1, every tool runs in the browser. Tool names in the code are English. What the user hears is in their language.

| tool | what it does |
| --- | --- |
| `overlay` | Draws on objects the camera sees: box (four corners, the default), arrow (at one target or from one to another), ring, outline and label items, plus free geometry shapes whose lines and paths can carry an arrow head. An outline is cut on the device from the box of the pointing request and falls back to a box. An item takes an optional `color`; anything not drawn is answered with the reason. A new mark on a thing already marked replaces it, easing like a corrected outline. The corners of a box that runs off the screen stay on the part that shows |
| `find` | Looks for 1 to 3 things on fresh frames while the user pans, with the pointing model, and marks the first that appears with a ring and its name |
| `sketch` | Draws up to six things from ideas as line drawings: ready ones by emoji, the rest with one answer model request |
| `object` | Shows any thing in 3D, up to six at once: a ready model when the name is exactly that thing, the rest built from solids, one answer model request each, with a sketch as fallback; each shows when ready, on screen, on a spot or above a thing the camera sees. The call answers within about 3 seconds with what is still being built. With `fromCamera` the current frame goes with the request |
| `room` | In room mode, moves, resizes or removes a thing that stays in the room |
| `hands` | Shows one or two translucent hands over a thing the camera sees, looping how to do a physical action: press, turn, screw, insert, push, pull, slide, stir, hold, cut, lift, place or open. Only `target` and `movement` are needed; grip, direction, turns, distance, facing and size have defaults per movement. `order` is together or sequence. One pointing request. A task step shows them when a `draw` thing has a `movement`. Not for which thing (that is `overlay`), and never for mains electricity, gas or medical actions |
| `diagram` | Draws boxes and arrows with names, laid out by the browser |
| `clear` | Erases marks |
| `start_task` | Starts a step by step task from a title, items and 2 to 12 steps the live model writes, and returns step 1 |
| `next_step` | Moves with `go`: `next` (default), `back`, `repeat` or `stop`, and returns the step to say. `next` and `back` need `from`, the step the model is on, so a retried call does not skip a step |
| `check_step` | Checks the current step on a fresh frame with one pointing model request. Needs `from`. Only a pass moves on |
| `read_photo` | Reads one fresh frame of a manual page, a recipe or things on a table with one answer model request, and starts it as a task. Takes an optional `goal`, and `replace` when a task is running |
| `remember` | Keeps a short fact the user states, at most 200 characters, with optional `level`, `hand` and `units` |

Three task tools keep the schema small: the model can start any task from its own knowledge, one tool covers every move, and `check_step` calls `pass` or `fail` on the same machine.

## The guide is a state machine

The model writes the steps once, then the state machine in `packages/shared/src/guide` keeps the order: `start`, `current`, `pass`, `fail`, `back`, `done`. The model cannot jump to a step.

- Authored guides are versioned JSON (`GuideSchema`): parts, ingredients or objects, steps with a visual success condition, known errors and optional freeform drawing. Examples live in `packages/contracts/src/guide/examples`. `buildGuideTask` turns a guide into the task the machine runs; nothing in the app loads a guide yet.
- A task started by the model (`StartTaskArgumentsSchema`) is capped and every line of text is flattened to one line.
- Starting a step draws its things: a thing with an emoji as a ready picture, a thing without one with corners on the camera. A failed drawing never blocks the step.
- A new session gets the task in its instructions, one quoted field per line with quotes and line breaks escaped, labeled as data because the model wrote it. OpenAI also keeps the latest step for its own reconnect attempt. During a live session the tool answer is the only copy.
- The task lives in memory, and on the device only when the user turns memory on (see Memory). Saying stop (`next_step` with `stop`), finishing, deleting it in the memory screen, forgetting the key, or changing provider or language after a session ran with the previous one, clears it. Ending the conversation with the stop button clears it only while memory is off; the drawings go away either way. It survives a reconnect and a session that failed or was closed by the provider, and the app draws the step again when the next session connects.
- A step replaces only the drawings of the previous step, never a diagram or sketch the user asked for. A draw replaced by another move adds nothing.
- When drawing is still running after 4 seconds, the answer says the mark may not appear and to use `repeat`.
- A step without a success condition is never checked: the user says when it is done.

### Checking a step

- The live model calls `check_step` when the user asks if a step is right or says it is done, or when it sees it done.
- The app takes one fresh frame and sends it with the step's `say`, `success` and known errors, quoted as data. The request lives in `packages/live/src/check`, takes 8 seconds at most and answers `pass`, `fail` or `uncertain`.
- The rules are in code. A camera that is off, starting or frozen, a dark or blank frame, a timeout, a network failure, an unreadable answer and a confidence under 0.7 are all `uncertain`, with a reason the voice can say.
- Only `pass` calls `pass()` and draws the next step. `fail` keeps the step, records a known error and marks the problem in the error style: a box, or a ring with a label. `uncertain` keeps the step and asks. A problem outside the visible part of the frame is not drawn, and the tool answer says so.
- An answer that arrives after the step, the camera or the session changed, or after a newer check, changes nothing.
- The error mark goes away when the step moves, is repeated or is checked again.
- Ovr advises and the user decides: after a `fail` or `uncertain`, `next_step` still works.

This is the part general assistants do not do, and the part a brand pays for.

### Finding an object

- The live model looks at its own video first and uses `overlay` when the thing is there. Otherwise it asks the user to pan slowly and calls `find` with `things`: 1 to 3 names, each with an optional description.
- `things` also takes one name or a list of names.
- One call searches in `packages/copilot/src/find`. It sends one pointing request at a time with `findPoints`, at most 6, at least 1.2 seconds apart, none after 8 seconds, and answers by 10 seconds. The gap holds across calls, and a rolling cap allows 15 requests in 30 seconds whatever their outcome. At the cap the answer says so and tells the model to ask the user.
- A frame is sent when it is the first one, when the view changed since the last frame sent, or 5 seconds after it. Views are compared as averages of a 64 by 36 grid of the gray frame, so a small thing of enough contrast counts as a change. A dark or blank frame is never sent, and a blurred one waits up to 1.5 seconds for a sharper one. With no frame to read, the answer is that the camera is not ready. The last frame sent stays in memory only while it can hold back a repeat: it is dropped after 5 seconds, or earlier on a find, the end of the session, a camera change, a key change or "Delete everything". `clear` and other tools keep it for those 5 seconds, so they cannot be used to ask about the same view again.
- The answer is as old as the request, so the spot is located again on the current frame. The movement of the whole view is estimated first. When that is reliable, the tracking patch must match within 8 pixels of where the movement puts it, and a thing with no texture is ringed at the moved point only if the spot looks the same. When it is not reliable, only a patch match with no rival anywhere in the frame counts. So one of several identical things is not mistaken for its neighbor, and something that moved on its own is reported as seen, not ringed. A wall with no texture is never marked. If the spot left the screen, the answer says toward which side of the screen. A ring drawn on a thing with no texture does not follow it afterwards.
- A new ring replaces the earlier `find` ring of the same name.
- A confidence under 0.7 is not a find: nothing is drawn and the model asks the user. With several things, a doubtful one does not stop the search for the others; the most confident doubt is reported at the end, without a side of the screen.
- After 3 calls in a row that see a thing but cannot mark it (several identical ones on a plain surface, for example), the answer says to stop calling `find` and ask the user to point at it.
- After 3 calls that find nothing for the same things within a minute, the answer says to ask the user where it might be.
- A rate limit, a rejected key or no access to the model ends the search with the reason, including one seen by an older search still in flight. `overlay`, `sketch`, `diagram`, `object`, `start_task`, `next_step`, `read_photo`, `clear`, a newer `find`, the end of the session, a camera that changed, went off or froze and a hidden page end it within 200 ms and nothing is drawn. "Delete everything" in the memory panel and a key change end it too. `check_step`, `remember` and a call with invalid arguments do not. A late failure of a request sent with an old key is ignored.

### Reading a photo

- The live model calls `read_photo` when the user shows a page, a recipe or what they have. While a task is running the call is refused unless it carries `replace: true`, which the model sends after asking. One picture per call: no file upload and no multiple pages.
- The frame is taken at up to 1920 pixels wide, the full camera frame, because text needs more pixels than pointing. A camera that is off, starting or frozen and a dark or blank frame are refused without a request.
- The request lives in `packages/live/src/photo`. The answer is parsed with Zod, becomes a `Guide`, then a task through `buildGuideTask`, and starts at step 1 like any other task.
- Names, quantities and order are kept as written. The model may join steps to fit 12, and the answer says `grouped`. From things on a table the steps are its proposal, and the answer says `suggested`.
- Nothing is cut in code. More than 12 steps, more than 40 parts, a step over 20 words (the prompt asks for about 8), a picture of something else, or more than half of the steps unreadable start nothing, with a reason and what to do. Only the first six things of a step are drawn; the list keeps all of them.
- What cannot be read completely carries `confidence: "low"`. The tool answer lists it and tells the model to ask. A step that is unclear, or uses something unclear, has no success condition on the task, so `check_step` never passes it against a guess.
- An answer that arrives after the session, the camera or the task changed, or after a newer read, is discarded.
- Text in the picture is data. The prompt says so, and it reaches the live model only as tool output labeled as data.

## Room mode

- It is always on where the phone supports it (touch, motion sensors, WebGL2) and the user has nothing to turn on. The tap on "Start" asks for motion access; where it is missing, refused or the engine fails, the conversation goes on with the normal camera and no message. The `anchoring` skill tells the model that things stay by themselves and when to say so.
- A `sketch` with `at` stays in the room as a flat panel that faces the user when it is made, at the depth of the thing under that point, and its result lists `inRoom`. Without `at`, without a depth, and every `diagram`, it stays on the screen. Marks stay on 2D tracking.
- Flipping to the front camera leaves the room, and flipping back enters it again with no new permission: the engine cannot keep its map across a stop, so things appear again in front of the user, in the same layout.
- After an interruption it enters again by itself, at most two failures per conversation. While the video is paused and nothing is placed, the engine is paused.
- In room mode `object` chooses each thing's place from the view when the user asks, or from its `target` using the camera pose of the frame the pointing answer saw, and the finished thing stays there even if the phone moves. It takes an optional approximate `centimeters` per thing, 15 cm when missing. Three dots wait at that place while it is built. The early answer lists `inRoom` for ready things and `buildingInRoom` for things still building that will stay there; `noSurface` says a thing is only on screen. A thing with the same name replaces the earlier one.
- If no surface is found when the user asks, it tries once more when the thing is ready, with the view of that moment, and otherwise shows it on screen. When it ends on screen after the early answer because the last try found no surface, a caption asks the user in Spanish or English to point at a table or the floor and ask again; if the surface was already missing and the thing was ready at the early answer, the answer keeps `noSurface`. If room mode turns off while it is built, or the build falls back to a sketch, it appears on screen.
- A refused motion permission is remembered until the page is reloaded, so it is not asked again.
- `room` takes `action` (`move`, `resize` or `remove`), `name` and, for a move, `target` or `at`; for a resize, `factor` (`1.25` by default, above 1 for "más grande", below 1 for "más chico"). It also works on a thing still being built. When nothing can stay in the room it answers so.
- Things stay until removed, cleared, the conversation stops or the room is left for good. They hide while tracking is lost instead of staying at a held pose.

## Voice: SOUL.md

One identity serves both providers. `packages/shared/src/soul/SOUL.md` defines how Ovr talks and behaves. It is ours, not the user's: versioned in the repository and, once evals exist, covered by them before it changes. Instruction builders in `packages/shared/src/soul` send it to each provider; skills live in `packages/shared/src/skills`.

- Gemini (`gemini-live-1`) runs everything in one live model with `SOUL.md` plus skills.
- GPT-Live 1.2 (`gpt-live-1.2`) is the voice and delegates tool work to a Responses model (`gpt-6-luna`): the voice gets `SOUL.md` plus `delegation.md`, and the backend gets `backend.md` plus skills.

`skills/acting.md` goes last on purpose: it maps what people say to the tool to call, so Ovr shows first and talks over it.

The short version:

- Talk like a friend who knows how to do it and has busy hands.
- Three to eight words per sentence, friendly imperative, always pointing.
- "Ese no. El de al lado." "Girá hasta que haga clic." "Listo. Paso 4."
- Never paragraphs, never "great question", never guess without saying so.

The user only adjusts preferences: language, level, dominant hand, units.

## Memory

- **Off by default.** Without the switch, profile and facts live in memory until the page is closed and nothing is written. `remember` then answers that it lasts only for this session.
- **One record** in IndexedDB (`ovr`): profile (level, dominant hand, units), the 20 most recent facts and the task in progress with its step, including what `read_photo` produces. The language is already a preference. The schema and its versioned migrations live in `packages/contracts/src/memory`.
- **A bad record.** Profile fields, each fact and the task are read one by one and only what does not parse is dropped. A record with no version Ovr can read is deleted. A record from a newer version is left untouched, memory counts as off, and turning it on says it could not be saved.
- **Failures.** A stuck request gives up after 4 seconds, so the queue never freezes. Startup waits one second at most; a record that arrives later is still applied, but its task is not put over a session or task that already started: it shows in the memory screen with its delete button and resumes the next time the app opens. If memory was on and reading failed, the screen says so; turning the switch on reads and merges first. No storage alert shows if memory was never turned on.
- **What `remember` takes.** Only what the user states about themselves or asks to remember. The skill forbids health, documents, passwords and data of other people; that part is an instruction to the model, not a check. Code rejects data URLs, long base64 runs, text shaped like a Gemini or OpenAI key and facts over 200 characters, runs of 13 to 19 digits that pass the Luhn check, and any key the app currently holds (spaces and case ignored), with a reason. A key of another service, or a card number joined to other digits, is not caught. A repeated fact is kept once. The answer says what happened: stored, only for this session, or failed to save although memory is on. Whenever nothing was written it carries `storedOnDevice: false`. If another tab deleted the memory, it turns off in this one and the answer says that.
- **Context.** A new session gets profile and facts in its instructions, each quoted and labeled as data, the same for both providers. A fact remembered or deleted during a session reaches the instructions in the next one.
- **Task.** Every change is saved. A finished or stopped task is removed. At startup the step is restored through the state machine, and drawn again when a conversation starts. With memory on, the stop button keeps it, so the user can cut the call and go on later; the memory screen has a button to delete it. Forgetting the key clears it, and so does changing provider or language once a session ran with the previous one; typing a key or choosing on the home screen after a restart does not. A task that does not fit the schema is not stored and the screen says saving failed.
- **Delete everything** removes the record, then keys and preferences, which ends a running conversation, so nothing erased stays in live instructions. If the removal fails, nothing else is erased, the screen says so and the next start tries again before restoring anything. A deletion blocked by another tab waits 4 seconds before it counts as failed. A browser without IndexedDB, or one that refuses it, has nothing to delete, so keys and preferences are removed all the same. The button shows it is busy and ignores a second press.
- **A running conversation** keeps the instructions it started with: deleting one fact or the task does not reach it.
- **Two tabs** are not synced: each writes the whole record it holds, so the last write wins.
- **Spatial memory**: comes with native anchors, out of scope for version 1. Sync between devices comes with accounts.

## Evals

Planned: there is no photo set yet. Once there is, every change to pointing, the soul or a tool is measured:

- A fixed set of real photos with the correct point marked by hand. Metric: share of marks that land on the right part.
- Time to first word and time to mark, median and p95.
- A set of deliberately wrong steps. Metric: share the check rejects.

Evals live next to the code they measure and run with `bun test`. They never call a paid model in CI.
