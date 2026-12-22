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
    A real time visual copilot. Point your camera at something, talk to it, and it shows you what to do.
    <br />
    <br />
    <a href="documentation">Explore the documentation »</a>
  </p>
</div>

## The problem

Help for physical things lives in text. A manual says "loosen the second screw from the left" and you are holding a phone in one hand and a screwdriver in the other. A video shows someone else's machine. A chatbot cannot see what you see.

## The solution

**Ovr** sees through your camera, listens to your voice and answers out loud. When it needs you to look at something, it marks it on the live image: a ring on the right screw, an arrow to the right port, an outline around the right part. It can also draw things and diagrams on the video.

Version one runs in the browser with the computer webcam. Guided tasks can check a step on the camera. Guides from a manual, phones and headsets come later.

## How it works

1. You pick Gemini or OpenAI in the app and paste your own API key.
2. The web app opens the camera and the microphone after you allow them.
3. The browser talks to the provider directly, over WebRTC. Ovr has no model key and no server that receives your audio or video.
4. When Ovr needs to point at something, the browser asks the provider's vision model for coordinates and draws the mark over the video.

Read more in [context](documentation/context.md), [engineering](documentation/engineering.md), [agent](documentation/agent.md), [costs](documentation/costs.md) and [security](documentation/security.md). The roadmap is in [plan](documentation/plan.md).

## Getting started

You need [Bun](https://bun.sh) 1.4, Chrome with a webcam and a microphone, and one API key. Other browsers are not tested yet. No environment variables or `.env` files are needed.

```bash
git clone https://github.com/francogalfre/ovr.git
cd ovr
bun install
bun run dev
```

Open `http://localhost:5173`, choose a provider, paste the key and allow the camera and microphone.

| provider | get a key | cost |
| --- | --- | --- |
| Gemini | [Google AI Studio](https://aistudio.google.com/apikey) | has a free tier with a small daily quota; free content is used to improve Google's products |
| OpenAI | [OpenAI platform](https://platform.openai.com/api-keys) | paid, billed per minute. A full session with a real key is not verified yet |

The key stays in memory and is forgotten when you close the tab, unless you choose "Remember on this device". Create a key only for Ovr and set a spending limit on it. Details in [keys](documentation/keys.md), prices in [costs](documentation/costs.md).

Gemini's terms require users to be 18 or older and allow only paid use for apps offered in the European Economic Area, Switzerland or the United Kingdom, see [security](documentation/security.md).

Other commands are in [workflow](documentation/workflow.md).

## Repository

| path | what it is |
| --- | --- |
| [`applications/web`](applications/web) | The PWA: camera, voice, marks. Vite, React 19, Tailwind 4 |
| [`applications/edge`](applications/edge) | The Cloudflare Worker: serves the static PWA |
| [`applications/mobile`](applications/mobile), [`applications/meta-quest`](applications/meta-quest) | Empty shells for later apps |
| [`packages/gemini`](packages/gemini), [`packages/openai`](packages/openai) | One provider each: live session and model calls |
| [`packages/live`](packages/live), [`packages/shared`](packages/shared), [`packages/contracts`](packages/contracts) | Provider choice, Ovr's voice and tools, shared types |
| [`packages/observability`](packages/observability), [`packages/configuration`](packages/configuration) | Local logs, tool configuration |
| [`documentation`](documentation) | The source of truth for humans and agents |
| [`.agents`](.agents) | Agent rules, skills, subagents and shared memory |

## License

[MIT](LICENSE). Contributions: [CONTRIBUTING.md](CONTRIBUTING.md).

The ready drawings in `applications/web/public/pictures.json` are adapted from [OpenMoji](https://openmoji.org), the open-source emoji and icon project, licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Only the black lines were kept and converted to paths.

The 3D models in `applications/web/public/models` come from [Kenney](https://kenney.nl): [Food Kit](https://kenney.nl/assets/food-kit) and [Survival Kit](https://kenney.nl/assets/survival-kit), both CC0. Each folder keeps its license. Only the texture path inside each file was changed.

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
