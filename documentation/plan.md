# Plan

The order of the work. Each step has a goal and a done criterion that can be checked. Read it before starting a new piece of work, and tick a step only when its criterion holds, proved by the code or by a dated line in the documentation.

Direction: each user brings a Gemini or OpenAI key, the browser calls the provider directly, web first, then tracking, then augmented reality.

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

- [x] The user pastes a Gemini or OpenAI key that stays in the browser.
- [x] The browser opens the live session directly, sends audio and camera video, and plays the answer (both providers in code).
- [x] `SOUL.md` is part of the system instruction.
- [x] A real Gemini session works (2026-12-22, voice and pointing).
- [ ] A real OpenAI session works.
- [ ] Interrupting Ovr by talking is checked in a real session on both providers.
- [ ] Time from the end of the question to the first word is measured, median and p95, on a real laptop.
- [ ] The real session length of each provider is written in [engineering.md](./engineering.md).

## Step 2: marks and drawings on the camera

Milestone: [Phase 2 · Marks and AR on the camera](https://github.com/francogalfre/ovr/milestone/3).

Goal: Ovr names an object and a ring appears on it.

Done when:

- [x] The `overlay` tool asks the provider's pointing model from the browser and draws on a canvas over the video.
- [x] Marks follow the object with 2D tracking in code, checked with synthetic video.
- [x] The `sketch` and `diagram` tools draw things and diagrams.
- [ ] Tracking is checked with a real camera.
- [ ] The scene index runs when the microphone is pressed.
- [ ] A test set of 50 real photos of half assembled furniture and its hardware exists, with the right point marked by hand. Pointing accuracy and time to mark are measured on it.

## Step 3: assemble a piece of furniture end to end

Milestone: [Phase 3 · Guides end to end](https://github.com/francogalfre/ovr/milestone/4).

Goal: the 45 second demo video.

Done when:

- [ ] A photo of a manual page becomes guide steps.
- [ ] Ovr marks the parts of each step and checks the step before moving on.
- [ ] Recipes and finding objects work with the same tools.
- [ ] The first real video of someone assembling a flat pack piece of furniture with Ovr is recorded.

## Step 4: phone, augmented reality and first users

Milestone: [Phase 4 · Mobile, Meta Quest and first users](https://github.com/francogalfre/ovr/milestone/5).

Goal: twenty people use it.

Done when:

- [ ] The installed PWA uses the rear camera on phones.
- [ ] Android uses WebXR anchors instead of 2D marks.
- [ ] A wake word runs in the browser.
- [ ] Twenty people have used it, and what broke is written down.

## Step 5: open it to strangers

Goal: people who are not developers can use it.

Done when:

- [ ] It is decided whether a home screen that asks for a key is enough or accounts and a paid plan are needed.
- [ ] The iPhone App Clip is decided from how many iPhone users stay without AR.

## Not built or not verified

Moved from the README on 2026-12-24.

What was tried: on 2026-12-22 the maintainer used the published site on their phone with a real Gemini key: conversation, recognizing tools and marking them worked. On 2026-12-24 a live Gemini session in headless Chrome marked a hammer and a washing machine screen with corners.

- Pointing arrows were tried only in headless Chrome, not with a real model. Neither corners nor arrows were tried on a phone.
- No real GPT-Live session has been tried. OpenAI support is tested only against a simulated provider.
- Guided tasks, step checks, photo reading, 3D objects and memory have not been tried with a real model.
- Room mode starts by itself where the phone supports it and keeps 3D objects and placed sketches where they were drawn. The maintainer tried an earlier version, started from a button, on an iPhone; starting by itself is not tried on a phone, and real sizes are approximate.
- Tracking, latency and pointing accuracy are not measured. Installing on a home screen is not tried.
- No native app for phones or Meta Quest, and no wake word.

