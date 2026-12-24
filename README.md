<div align="center">

<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="branding/social/logo-dark.webp">
  <img src="branding/social/logo-light.webp" alt="The Ovr eclipse logo" width="180">
</picture>

<h1>Ovr</h1>

<p>The copilot that draws what to do.</p>

[![CI](https://img.shields.io/github/actions/workflow/status/francogalfre/ovr/deploy.yml?branch=main&label=CI&style=flat&labelColor=0B0B0F&color=8B8B95)](https://github.com/francogalfre/ovr/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-8B8B95?style=flat&labelColor=0B0B0F)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-8B8B95?style=flat&labelColor=0B0B0F)](https://www.typescriptlang.org)
[![Bun](https://img.shields.io/badge/Bun-1.4-8B8B95?style=flat&labelColor=0B0B0F)](https://bun.sh)
[![Live site](https://img.shields.io/badge/live-site-8B8B95?style=flat&labelColor=0B0B0F)](https://ovr.francogalfre-code.workers.dev)

<br>

<img src="branding/social/hero.webp" alt="Marks drawing themselves on three photos: screws beside a furniture manual, a coffee machine switch and a washing machine program" width="800">

<p><sub>Photos with Ovr's marks placed on them, not a recorded session.</sub></p>

</div>

<br>

## What it is

Point your camera at a task and ask. Ovr answers out loud and draws on the picture what to touch next. It is an open source web app, and you bring your own Gemini or OpenAI key.

<br>

## What it can do

<div align="center">

<img src="branding/social/marks.webp" alt="Corners around a cup and a yellow arrow to a gauge on a coffee machine" width="48%">
<img src="branding/social/diagram.webp" alt="A four step wash cycle diagram over a washing machine" width="48%">
<br>
<img src="branding/social/object.webp" alt="A yellow 3D drill shown over a workbench" width="48%">
<img src="branding/social/hands.webp" alt="A translucent hand turning a knob clockwise" width="48%">

<p><sub>Screenshots of the app in headless Chrome, with photos as the camera and a simulated model. <a href="CREDITS.md#readme-pictures">Photo credits</a>.</sub></p>

</div>

| | |
| --- | --- |
| **Marks** | Corners around the thing you ask about, with a name if it helps |
| **Arrows** | Where to look, or where something goes |
| **Sketches** | A line drawing of what the camera cannot show |
| **Diagrams** | Boxes and links, laid out on the screen |
| **3D objects** | A thing you can see from every side, and on supported phones place in the room |
| **Ghost hands** | Translucent hands that show the movement: turn, press, pull |
| **Step by step** | A task split into steps, each one drawn |

<br>

## How it works

<div align="center">

<img src="branding/social/flow.svg" alt="Camera and microphone go to the live model, the model calls a tool, the tool draws on the camera, and tracking keeps marks on the thing" width="480">

</div>

1. Camera and voice go from your browser straight to Google or OpenAI. Ovr has no server that receives them.
2. When showing helps, the live model calls a tool.
3. The tool runs in your browser. To find a thing, it asks a second model about one frame.
4. Tracking runs on your device, so a mark stays on its thing when the camera moves.
5. The Cloudflare Worker only serves the app's files.

<br>

## Try it

1. Open **[ovr.francogalfre-code.workers.dev](https://ovr.francogalfre-code.workers.dev)**.
2. Choose a provider, create a key and paste it: [Google AI Studio](https://aistudio.google.com/apikey) or [OpenAI](https://platform.openai.com/api-keys).
3. Tap Start and allow the camera and microphone.

**Cost:** Ovr charges nothing, your provider bills your key. Gemini has a small free tier, OpenAI charges per minute. [Costs and limits](documentation/costs.md).

**Privacy:** your key stays in your browser and Ovr stores no frames. On Gemini's free tier, Google may use what you send. Gemini requires age 18 or older. [Security and privacy](documentation/security.md).

<br>

## Run it locally

You need [Bun](https://bun.sh) 1.4, a browser with a camera and microphone, and one key. No `.env` files.

```bash
git clone https://github.com/francogalfre/ovr.git
cd ovr
bun install
bun run dev
```

Open `http://localhost:5173`.

<br>

## Inside the repository

| folder | what is in it |
| --- | --- |
| `applications/web` | The web app people open |
| `applications/edge` | The Cloudflare Worker that serves it |
| `applications/mobile`, `applications/meta-quest` | Empty shells for later apps |
| `packages/contracts` | Shared types and their validation |
| `packages/shared` | Ovr's voice, skills and tool definitions |
| `packages/gemini`, `packages/openai` | One package per provider |
| `packages/live` | The same session and requests for either provider |
| `packages/drawing` | Everything Ovr draws |
| `packages/vision` | Everything Ovr sees: outlines and tracking |
| `packages/copilot` | Session, tools, tasks, memory and keys |
| `packages/ui` | React components and interface text |
| `packages/observability` | Logs and local diagnostics |

The full map is in [engineering](documentation/engineering.md). The source of truth for every rule is [documentation](documentation).

<br>

## Status

Early. A real Gemini session has held a conversation and marked tools, on a phone too (2026-12-22).
No real OpenAI session has been tried. Arrows, ghost hands, room mode, 3D, step checks and memory are not confirmed with a real model on a phone.
Accuracy and speed are not measured. The full list is in the [plan](documentation/plan.md#not-built-or-not-verified).

[Roadmap](documentation/plan.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Feedback](https://github.com/francogalfre/ovr/issues/new?template=feedback.yml) · [Credits and licenses](CREDITS.md)

Ovr is [MIT](LICENSE). Some parts have their own licenses, listed in [credits](CREDITS.md).
