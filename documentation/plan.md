# Plan

The order of the work. Each step has a goal and a done criterion that can be checked. Read it before starting a new piece of work, and tick a step only when its criterion holds.

## Step 0: scaffold

Milestone: [Phase 0 · Foundation](https://github.com/francogalfre/ovr/milestone/1).

Goal: a repository any agent or person can work in without asking how.

Done when:

- [x] Documentation, agent harness, rules and skills are in place.
- [x] Bun workspaces, Turborepo, TypeScript, Oxlint with anti-slop, Oxfmt, Lefthook and CI pass on a clean clone.
- [x] `applications/web` opens the computer webcam and shows it full screen.
- [x] `applications/edge` runs on Wrangler and answers a health check.

## Step 1: a PWA that sees and talks

Milestone: [Phase 1 · Sees and talks](https://github.com/francogalfre/ovr/milestone/2).

Goal: press the microphone, ask something about what the webcam sees, hear the answer.

Done when:

- The Worker creates the live session or issues short lived tokens. The real key never reaches the browser.
- The browser opens the live session directly, sends audio and one frame per second, and plays the answer.
- The user can interrupt Ovr by talking.
- `SOUL.md` is the system instruction.
- Time from the end of the question to the first word is measured, median and p95, on a real laptop.
- The live model choice and the real session length are written in [engineering.md](./engineering.md).

## Step 2: marks on the camera

Milestone: [Phase 2 · Marks on the camera](https://github.com/francogalfre/ovr/milestone/3).

Goal: Ovr names an object and a ring appears on it.

Done when:

- The `mark` tool calls the pointing model through the Worker and draws on a canvas over the video.
- The scene index runs when the microphone is pressed.
- Marks follow the object with 2D tracking for small movements.
- A test set of 50 real photos of half assembled furniture and its hardware exists, with the right point marked by hand. Pointing accuracy and time to mark are measured on it.

## Step 3: assemble a piece of furniture end to end

Milestone: [Phase 3 · Guides end to end](https://github.com/francogalfre/ovr/milestone/4).

Goal: the 45 second demo video.

Done when:

- A photo of a manual page becomes guide steps.
- Ovr marks the parts of each step and checks the step before moving on.
- Recipes and finding objects work with the same tools.
- The first real video of someone assembling a flat pack piece of furniture with Ovr is recorded.

## Step 4: phone camera and first users

Milestone: [Phase 4 · Phone and first users](https://github.com/francogalfre/ovr/milestone/5).

Goal: twenty people use it.

Done when:

- The PWA is installable and uses the rear camera on phones.
- Android uses WebXR anchors instead of 2D marks.
- A wake word runs in the browser.
- Twenty people have used it, and what broke is written down.

## Step 5: paid tier

Goal: open it to strangers without losing money.

Done when:

- The paid GPT-Live plan is in use before strangers arrive.
- Accounts, a free minute limit and a paid plan exist.
- The iPhone App Clip is decided from how many iPhone users stay without AR.
