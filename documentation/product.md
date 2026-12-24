# Product requirements

The PRD for version 1. These are requirements, not a status report: what is built is ticked in [plan.md](./plan.md). What we build first, for whom, and how we know it works. Context lives in [context.md](./context.md), the order of the work in [plan.md](./plan.md).

## Promise

The copilot that draws what to do. "El copiloto que te dibuja qué hacer." What may be claimed is in [design.md](./design.md#how-ovr-talks-about-itself).

## Goal of version 1

A person sits at a desk with a laptop, opens Ovr in the browser, allows the webcam and the microphone, and finishes a real task with Ovr talking and marking the right objects on the camera.

Version 1 is a demo that has to convince in 45 seconds of video: someone assembling a piece of furniture with rings sitting on the right screws.

## Live engine

GPT-Live-1.2 and Gemini Live both listen, speak and see live video. GPT-Live-1.2 delegates tool work to a backend; Gemini runs everything in one model. The user picks Gemini or OpenAI in the app and pastes their own key, and both providers are called directly from the browser. GPT-Live gives no coordinates and does not draw on the camera, so pointing comes from a separate model.

## What Ovr adds on top of the live model

- The overlay layer: rings, arrows, boxes and labels drawn on the camera from our own pointing model, because GPT-Live returns no coordinates.
- Tracking: marks stay on the object while the camera or the object moves a little.
- Checked guides: a step machine that moves on only when a fresh frame passes the check.
- Memory: short task and user memory across steps, never images.
- SOUL.md: our versioned, tested voice and behavior, shared by both providers.

## Competitors

- **GPT-Live-1.2**: one of our two engines and a close substitute. It listens, speaks and sees live video, and delegates to a backend with tools. It does not draw or track marks, check steps, keep memory or carry SOUL.md.
- **Gemini Live**: our other engine, and a general assistant that sees and talks.
- **General assistants (ChatGPT, Gemini apps)**: describe what they see, but do not run a checked step-by-step guide.

## Users

| user | what they want | what they fear |
| --- | --- | --- |
| Person assembling or installing a product at home | Finish without mistakes and without reading a manual | Using the wrong screw and taking it all apart again |
| Person cooking or following a procedure | Know what comes next with busy hands | Losing their place, burning something |
| Brand that sells products to assemble (later) | Fewer support tickets and returns | A guide that gives wrong instructions under their name |

## Scope of version 1

In:

- A web app (PWA) that opens the computer webcam and the microphone.
- A live voice session: the user talks, Ovr answers by voice and can be interrupted.
- Marks drawn over the video: ring, arrow and label on the object Ovr points at.
- Marks that follow the object for small camera or object movements.
- A guide built from a photo of a manual page.
- A check of each step against a fresh frame, with a clear "done" or "not yet, look here".
- A visible indicator whenever a frame or audio leaves the device.

Out, on purpose:

- Accounts, payments and limits per user. They come with the paid tier.
- Native apps, App Clips and WebXR anchors.
- A wake word. The microphone button starts every session.
- Storing video or photos.
- Guides uploaded by brands.

## Requirements

### Camera and voice

1. The app asks for camera and microphone permission with a short explanation of why, and works with only the microphone on a desktop browser.
2. Tapping the microphone starts the session and takes a good quality frame in the same moment. Tapping it again stops the session.
3. Ovr answers with its first word quickly enough to feel like a conversation. Target in the latency table below.
4. The user can interrupt Ovr at any time by talking.

The microphone uses tap to start and stop, not push to talk. The user can interrupt a live voice conversation by speaking, so there is no need to hold the button, and holding it gets in the way of busy hands.

### Marks

5. When Ovr names an object it can see, a mark appears on it.
6. The mark stays on the object when the camera or the object moves a little, and disappears when it cannot be tracked anymore.
7. The first marked object is white and each further one gets its own ink, so they can be told apart. The user can ask for any ink. Nothing else on the screen competes with them. See [design.md](./design.md).

### Guides and checks

8. A photo of a manual page becomes a list of steps with the parts and hardware of each step.
9. Ovr never jumps a step: it moves on only after the check passes or the user insists, and says so in a few words ("Listo. Paso 4.").
10. When a check fails, Ovr stops the user and marks the problem in the error color.
11. When confidence is low (two similar screws), Ovr asks instead of guessing.

### Privacy

12. Frames are sent only while a session is active, never in the background.
13. No video or photo is stored, on the device or on a server.
14. The user pastes their own model key. It stays in their browser. See [keys.md](./keys.md).

## Install on a phone

- iPhone (Safari): open the site, open the Share menu, tap "Add to Home Screen", turn on "Open as Web App", tap "Add" ([Apple guide](https://support.apple.com/guide/iphone/iphea86e5236/ios)).
- Android (Chrome): open the site, tap the menu, "Install and create shortcut", then "Install" ([Google guide](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid)).

The app needs a connection to talk to the provider. Installing on a home screen is not tried.

## Latency targets

Targets, not measurements. Every number is measured on real hardware before it is claimed.

| moment | target |
| --- | --- |
| Press the microphone to the first visible reaction | under 300 ms |
| End of the question to the first word of the answer | under 1 s |
| Spoken order to the mark on the right object | 1.5 to 2.5 s |
| Camera movement to the mark following it | one frame |
| Step done to the check in green | under 2 s |

## Success metrics

- **Pointing accuracy**: share of marks that land on the correct part, on a fixed test set of real photos with the right point marked by hand. This is the number that matters most.
- **Time to first word**: median and p95 from the end of the question.
- **Guide completion**: share of started guides that reach the last step.
- **Wrong step caught**: share of deliberately wrong steps the check rejects.

## Non goals

- Being a better general assistant than GPT-Live, Gemini or ChatGPT.
- Answering questions about anything off camera with long explanations.
- Supporting every browser. Version 1 targets current Chrome, Edge and Safari on desktop.

## Risks

- Large players can ship guides with drawing in one update. The defense is verified guides and real error data, not the model.
- Similar parts (screws that differ by a few millimeters) can defeat pointing. Mitigation: ask the user to spread the hardware on a flat surface, use the letters of the manual, confirm when unsure.
- Model names, prices and session limits change fast. [engineering.md](./engineering.md) records what we chose and when.
