<a id="readme-top"></a>

[![TypeScript][typescript-shield]][typescript-url]
[![Bun][bun-shield]][bun-url]
[![React][react-shield]][react-url]
[![Vite][vite-shield]][vite-url]
[![Cloudflare Workers][workers-shield]][workers-url]
[![Gemini][gemini-shield]][gemini-url]

<br />
<div align="center">
  <img src="branding/icons/large.png" alt="The Ovr eclipse logo" width="180">

  <h3 align="center">Ovr</h3>

  <p align="center">
    The copilot that draws what to do.
    <br />
    <br />
    <a href="documentation">Explore the documentation »</a>
  </p>
  <img src="branding/social/hero.webp" alt="Marks drawing themselves on three phone pictures: screws beside a furniture manual, a coffee machine switch and a washing machine program" width="800">
  <p><sub>Photos with Ovr's marks placed on them, not a recorded session.</sub></p>
</div>

## What it does

Point your camera and ask. Ovr answers out loud and draws on the picture: corners around the thing, an arrow where it goes, a sketch or a 3D object when that shows it better. Open source, in your browser, in Spanish or English, with your own key.

Open it: **[ovr.francogalfre-code.workers.dev](https://ovr.francogalfre-code.workers.dev)**

- Which knob do I turn? It marks it on the washing machine.
- Which screws go here? It marks them on the table.
- Where did the screwdriver go? It points at it if the camera sees it.

On 2026-12-22 the maintainer used the published site on their phone with a real Gemini key: conversation, recognizing tools and marking them worked. On 2026-12-24 a live Gemini session in headless Chrome marked a hammer and a washing machine screen with corners. Pointing arrows have not been tried with a real model, and neither has been tried on a phone.

## Start in a minute

1. Open the [site](https://ovr.francogalfre-code.workers.dev).
2. Choose Gemini or OpenAI, create a key, paste it.
3. Tap Start and allow the camera and microphone.

| provider | create a key | cost |
| --- | --- | --- |
| Gemini | [Google AI Studio](https://aistudio.google.com/apikey) | free tier with a small quota, or paid by tokens |
| OpenAI | [OpenAI platform](https://platform.openai.com/api-keys) | paid: $0.05 per active minute, $0.07 while sharing video, plus small model calls |

Create a key only for Ovr and set a spending limit on it.

## What it costs

Ovr charges nothing. Your provider bills your key. Figures read on 2026-12-22.

| 10 minutes with the camera on | estimate from list prices |
| --- | --- |
| Gemini, free tier | $0, within the quota |
| Gemini, paid tier | $0.27 to $3.15 |
| OpenAI | about $0.71 |

The Gemini free tier for the live model allows 5 requests per minute, 65,000 tokens per minute, 20 requests per day and 5 sessions at once, per project. These totals were not compared with a bill. Details and sources in [costs](documentation/costs.md).

## Camera, voice and keys

- Your key stays in memory and is gone when you close the tab, unless you choose "Remember on this device", which saves it in the browser.
- The browser sends your camera, voice and text straight to Google or OpenAI. Ovr has no server that receives them and stores no frames.
- Gemini free tier: Google may use your content to improve its products, and people may review it.
- OpenAI: not used for training unless you opt in. It may be kept 30 days or more for abuse monitoring.
- Gemini's terms require users to be 18 or older, limit the API to professional or business use, and allow only paid use for apps offered in the European Economic Area, Switzerland or the United Kingdom.

Read [security](documentation/security.md) before you show or say anything private. To report a vulnerability, see [SECURITY.md](SECURITY.md).

## Install on your phone

- **iPhone (Safari):** open the site, open the Share menu, tap "Add to Home Screen", turn on "Open as Web App", tap "Add" ([Apple guide](https://support.apple.com/guide/iphone/iphea86e5236/ios)).
- **Android (Chrome):** open the site, tap the menu, "Install and create shortcut", then "Install" ([Google guide](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid)).

The app needs a connection to talk to the provider.

## Not built or not verified

- Pointing arrows were tried only in headless Chrome, not with a real model. Neither corners nor arrows were tried on a phone.
- No real GPT-Live session has been tried. OpenAI support is tested only against a simulated provider.
- Guided tasks, step checks, photo reading, 3D objects and memory have not been tried with a real model.
- Room mode starts by itself where the phone supports it and keeps 3D objects and placed sketches where they were drawn. The maintainer tried an earlier version, started from a button, on an iPhone; starting by itself is not tried on a phone, and real sizes are approximate.
- Tracking, latency and pointing accuracy are not measured. Installing on a home screen is not tried.
- No native app for phones or Meta Quest, and no wake word.

The roadmap is in [plan](documentation/plan.md).

## Feedback

Use "Send feedback" in the options on the home screen, or [open the feedback form](https://github.com/francogalfre/ovr/issues/new?template=feedback.yml). Issues are public: never paste keys, photos or private data.

## Run it locally

You need [Bun](https://bun.sh) 1.4, a browser with a camera and microphone, and one key. No `.env` files.

```bash
git clone https://github.com/francogalfre/ovr.git
cd ovr
bun install
bun run dev
```

Open `http://localhost:5173`. Other commands are in [workflow](documentation/workflow.md).

## Project layout

| path | what it is |
| --- | --- |
| [`applications/web`](applications/web) | The PWA: camera, voice, marks. Vite, React 19, Tailwind 4 |
| [`applications/edge`](applications/edge) | The Cloudflare Worker that serves the PWA |
| [`applications/mobile`](applications/mobile), [`applications/meta-quest`](applications/meta-quest) | Empty shells for later apps |
| [`packages`](packages) | Providers, Ovr's voice and tools, drawing, vision, shared types, logs and configuration |
| [`documentation`](documentation) | The source of truth: [context](documentation/context.md), [engineering](documentation/engineering.md), [agent](documentation/agent.md) |

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Credits and licenses

Ovr is [MIT](LICENSE).

Room mode uses the XR Engine by Niantic Spatial, Copyright © 2026 Niantic Spatial, Inc., provided without warranties, under the [8th Wall engine license](https://8thwall.org/docs/engine/license). It is not covered by Ovr's MIT license. Its license and notices are served next to it.

The ready drawings in `applications/web/public/pictures.json` are adapted from [OpenMoji](https://openmoji.org), the open-source emoji and icon project, licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Only the black lines were kept and converted to paths.

The photos in the hero and the link preview are by [Nik](https://unsplash.com/photos/egYiNe3ARvc), [Johannes Hofmann](https://unsplash.com/photos/ZYwIsEohync) and [Limi change](https://unsplash.com/photos/oIF2P4VcBBY), under the [Unsplash License](https://unsplash.com/license). The marks on them were placed by hand with Ovr's own renderers.

The 3D models in `applications/web/public/models` come from [Kenney](https://kenney.nl): [Food Kit](https://kenney.nl/assets/food-kit) and [Survival Kit](https://kenney.nl/assets/survival-kit), both CC0. Each folder keeps its license. Only the texture path inside each file was changed.

The ghost hands are the [generic hand](https://github.com/immersive-web/webxr-input-profiles/tree/main/packages/assets) of WebXR Input Profiles (`@webxr-input-profiles/assets` 1.0.20), MIT, Copyright (c) 2019 Amazon. The notice is in `applications/web/public/hands/LICENSE.txt`; the files are unchanged.

Outlines use [MagicTouch](https://ai.google.dev/edge/mediapipe/solutions/vision/interactive_segmenter) and the [MediaPipe Tasks](https://www.npmjs.com/package/@mediapipe/tasks-vision) runtime by Google, both Apache 2.0, run on your device. The model is `applications/web/public/segmentation/magic_touch.tflite`, unchanged.

<!-- MARKDOWN LINKS & IMAGES -->

[typescript-shield]: https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white
[typescript-url]: https://www.typescriptlang.org/
[bun-shield]: https://img.shields.io/badge/Bun-000000?style=for-the-badge&logo=bun&logoColor=white
[bun-url]: https://bun.sh/
[react-shield]: https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB
[react-url]: https://react.dev/
[vite-shield]: https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white
[vite-url]: https://vite.dev/
[workers-shield]: https://img.shields.io/badge/Cloudflare_Workers-F38020?style=for-the-badge&logo=cloudflareworkers&logoColor=white
[workers-url]: https://workers.cloudflare.com/
[gemini-shield]: https://img.shields.io/badge/Gemini_Live-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white
[gemini-url]: https://ai.google.dev/gemini-api/docs/live
