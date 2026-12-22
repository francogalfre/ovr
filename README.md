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

**Ovr** sees through your camera, listens to your voice and answers out loud. When it needs you to look at something, it marks it on the live image: a circle on the right screw, an arrow to the right port. It walks you through a task step by step and checks each step before it moves on.

Version one starts with the computer webcam in the browser. Phones and glasses come later.

## How it works

1. The web app opens the camera and the microphone after you allow them.
2. The browser talks to the provider you pick, Gemini or GPT-Live-1.2, over WebRTC with your own key. Both providers are called directly from the browser.
3. When Ovr needs to point at something, the browser asks the provider's pointing model for coordinates and draws the mark over the video.
4. A guide keeps the steps of a task, checks each one against the camera and remembers what you did.

Read more in [context](documentation/context.md), [product](documentation/product.md), [engineering](documentation/engineering.md), [agent](documentation/agent.md) and [security](documentation/security.md). The roadmap is in [plan](documentation/plan.md).

## Repository

| path | what it is |
| --- | --- |
| [`applications/web`](applications/web) | The PWA: camera, voice, marks. Vite, React 19, Tailwind 4 |
| [`applications/edge`](applications/edge) | The Cloudflare Worker: serves the static PWA |
| [`packages/configuration`](packages/configuration) | Shared TypeScript, Oxlint and Oxfmt configuration |
| [`documentation`](documentation) | The source of truth for humans and agents |
| [`.agents`](.agents) | Agent rules, skills, subagents and shared memory |

## Getting started

```bash
bun install
cp applications/edge/.dev.vars.example applications/edge/.dev.vars
bun run dev
```

Details in [workflow](documentation/workflow.md) and [environment](documentation/environment.md).

## License

[MIT](LICENSE). Contributions: [CONTRIBUTING.md](CONTRIBUTING.md).

The ready drawings in `applications/web/public/pictures.json` are adapted from [OpenMoji](https://openmoji.org), the open-source emoji and icon project, licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Only the black lines were kept and converted to paths.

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

The 3D models in `applications/web/public/models` come from [Kenney](https://kenney.nl): [Food Kit](https://kenney.nl/assets/food-kit) and [Survival Kit](https://kenney.nl/assets/survival-kit), both CC0. Each folder keeps its license. Only the texture path inside each file was changed.
