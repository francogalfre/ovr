# Context

What Ovr is, who it is for, and the words we use. Read it before any product decision.

## One line

Ovr is a real-time visual copilot. You point a camera at a task, talk to it, and it answers by voice and draws on the camera what to touch next: a ring on the right screw, an arrow, a label, the next step.

> Don't tell me. Show me.

## The problem

Manuals, recipes and tutorials explain. People still get stuck, because the hard part is not reading the step, it is finding the part the step talks about and knowing if they did it right. Every wrong screw on a piece of furniture is a support ticket or a return the brand pays for.

General assistants that see through the camera already exist. GPT-Live-1.2 listens, speaks and sees live video full duplex, and can delegate tool work to a backend. Ovr runs on either one, chosen by the user with their own key, behind one interface. General assistants describe the scene and, at most, highlight an object. None of them finishes a long task with you: knowing which step you are on, pointing the exact part, keeping the mark on the object while the camera moves, and checking each step before moving on. These live models are both our engines and our closest substitutes.

## What Ovr is

- A guide that runs a task step by step, not a chat about a picture.
- Voice first. Short sentences, imperative and friendly, always pointing.
- Marks drawn on the live camera, attached to the real object.
- A check after every step: the camera confirms the step is done, or Ovr stops you and shows what is wrong.
- The layer the live models alone do not provide: the overlay layer, tracking, checked guides, memory and SOUL.md.

## What Ovr is not

- Not a general assistant that "can see". GPT-Live, Gemini, ChatGPT and others do that. They are both our engines and our closest substitutes.
- Not a remote expert tool. No human draws on the camera.
- Not a recording app. Video is not stored.
- Not a model reseller. Each user brings their own model key.

## The three uses

This is the goal. A task the live model starts by voice runs step by step; guides from a manual are not built yet, and step checks have not been tried with a real model. All three run on the same tools: a list of steps, point, check, move on.

1. **Assemble something.** The user photographs the manual page or uploads the PDF. Ovr turns it into steps with the parts and hardware of each one, marks the right part on every step and checks it before moving on.
2. **Find things.** "Where is the Phillips screwdriver?" Ovr marks it on the current frame. If it is not visible, it asks the user to sweep the room with the camera.
3. **Follow the next step.** A recipe or any procedure: Ovr reads it from a photo or the web, builds the steps and marks the ingredient or tool that comes next.

The first niche is assembly and installation of products (furniture, appliances, routers, 3D printers), where every mistake costs the brand money.

## Where it starts

Version 1 runs in the browser and starts with the computer webcam. The phone camera, Android with WebXR anchors and an iPhone App Clip come after. See [plan.md](./plan.md).

## Glossary

| word | meaning |
| --- | --- |
| guide | A versioned list of steps for one task, with the parts, the success condition and the common errors of each step |
| step | One action in a guide. Ovr only moves to the next step when the check passes |
| mark | Something Ovr draws on the camera: ring, arrow, label, path |
| point | A model answer that places an object on a frame, as `[y, x]` normalized to 0 to 1000 |
| anchor | A mark attached to an object so it stays on it while the camera moves |
| check | Comparing a new frame with the success condition of the current step |
| session | One live voice and video connection with the model, open only while Ovr is active |
| scene index | The list of visible objects and their points, computed when the user presses the microphone, before the question ends. Planned, not built |
| soul | `SOUL.md`, the voice and behavior of Ovr. Ours, versioned, tested |
| edge | The Cloudflare Worker that serves the app's static files |

## Open questions

- **The name.** OVR is taken by an augmented reality app with a crypto token, in the same trademark classes. A USPTO search for "OVR" in classes 9 and 42 is due before spending on the brand. The fallback name is Ghosthand.
- **Pricing.** Per guide and per completed session for brands, free for end users. Not validated.
