<div align="center">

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

Point your camera at what you are doing and ask. Ovr answers out loud and draws on the picture what to touch next. It is an open source web app that runs on your own Gemini or OpenAI key.

<br>

## What it does

### Marks what you mean

<p align="center"><img src="branding/social/marks.webp" alt="Corners around the pressure gauge of a coffee machine and a yellow arrow pointing at a cup" width="720"></p>

Ask where something is and Ovr puts four corners around it, or points at it with an arrow.

<br>

### Draws what you cannot see

<p align="center"><img src="branding/social/diagram.webp" alt="A four step wash cycle diagram over a washing machine" width="720"></p>

When words are not enough it draws a sketch or a diagram over the camera, like the order of a wash.

<br>

### Puts things in 3D on your table

<p align="center"><img src="branding/social/object.webp" alt="A 3D Christmas tree shown on a wooden table" width="720"></p>

Name a thing and Ovr builds it from simple solids and shows it over the camera. Keeping it on the table while you move takes a phone with motion sensors, and is still being tested.

<br>

### Shows how with ghost hands

<p align="center"><img src="branding/social/hands.webp" alt="A translucent hand turning the lid of a jar, with an arrow for the direction" width="720"></p>

A translucent hand acts out the movement on the thing itself: turn, press, pull.

<br>

### Takes you step by step

<p align="center"><img src="branding/social/steps.webp" alt="Three steps of building a stool, each with corners on the next thing to take or read" width="720"></p>

Say what you want to make and Ovr splits it into steps. It draws one at a time and moves on when you say so.

<p align="center"><sub>Screenshots of the app in headless Chrome, with photos as the camera and a simulated model. <a href="CREDITS.md#readme-pictures">Photo credits</a>.</sub></p>

<br>

## How it works

<p align="center">
<picture>
  <source media="(max-width: 600px)" srcset="branding/social/flow-narrow.svg">
  <img src="branding/social/flow.svg" alt="Your voice and camera go to the live model. The model calls a tool. The tool draws on the camera. Tracking on your device keeps marks on the thing." width="720">
</picture>
</p>

Your voice and camera go from the browser straight to the model you chose, with no Ovr server in between. When showing helps, the model calls a tool, and the tool draws on the camera.

To find a thing, the tool asks a second model about one frame. After that, tracking on your device keeps the mark on it.

<br>

## Try it

Open **[ovr.francogalfre-code.workers.dev](https://ovr.francogalfre-code.workers.dev)**, paste a key from [Google AI Studio](https://aistudio.google.com/apikey) or [OpenAI](https://platform.openai.com/api-keys) and tap Start. Your key stays in your browser, and your provider [bills what you use](documentation/costs.md).

On Gemini's free tier Google may use what you send, and Gemini requires age 18 or older ([security and privacy](documentation/security.md)).

<br>

## Run it

With [Bun](https://bun.sh) 1.4 and no `.env` files, run this and open `http://localhost:5173`.

```bash
git clone https://github.com/francogalfre/ovr.git
cd ovr
bun install
bun run dev
```

<br>

## Inside

<p align="center"><img src="branding/social/layers.svg" alt="The code in layers, from top to bottom. Applications: web app and server. ui: screens and text. copilot: session and tools. vision: outlines and tracking. drawing: everything drawn. live: either provider. gemini and openai: one provider each. shared: voice and tools. contracts, the base: types and checks. observability, at the side: local logs." width="480"></p>

Dependencies only go down: each layer may use the ones below it, never the ones above. The full map is in [engineering](documentation/engineering.md), and [contributing](CONTRIBUTING.md) follows one request through it.

<br>

## Status

Early. The maintainer has used it on a phone with a real Gemini key, where conversation, marks and an earlier room mode worked. OpenAI, ghost hands, steps and 3D are still to be tried with a real model; the [plan](documentation/plan.md#not-built-or-not-verified) lists the rest.

<br>

[Roadmap](documentation/plan.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Feedback](https://github.com/francogalfre/ovr/issues/new?template=feedback.yml) · [Credits and licenses](CREDITS.md)

Ovr is [MIT](LICENSE). Some parts have their own licenses, listed in [credits](CREDITS.md).
