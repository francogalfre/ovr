# Contributing

The source of truth is [documentation/](./documentation/). If a rule is not written there, it is not a rule.

## How a request travels

| step | what happens | where |
| --- | --- | --- |
| 1 | You speak. The browser sends your voice and camera to the live model | `packages/copilot`, `packages/gemini`, `packages/openai` |
| 2 | The model knows who it is and which tools it has | `packages/shared` |
| 3 | The model calls a tool with arguments | `packages/live` |
| 4 | The arguments are validated and the tool runs | `packages/contracts`, `packages/copilot` |
| 5 | If it needs a position, a second model looks at one frame | `packages/live` |
| 6 | The result is drawn on the camera | `packages/drawing` |
| 7 | The drawing follows the object | `packages/vision` |
| 8 | The tool answers, and the model speaks | `packages/copilot` |

The buttons and screens are in `packages/ui`. The app that puts it together is `applications/web`. The layout and its boundaries are in [engineering.md](./documentation/engineering.md).

## Add a tool in five steps

1. Describe its arguments with a Zod schema in `packages/contracts`.
2. Define its name, description and parameters in `packages/shared`, and add it to the tool catalog.
3. Tell the model when to use it, in a skill in `packages/shared`.
4. Write what it does in `packages/copilot` and route the call to it. Drawing code goes in `packages/drawing`.
5. Test it with a fake model and fake devices, and update [agent.md](./documentation/agent.md).

## Commands

No environment variables are needed: you paste your own Gemini or OpenAI key in the app. Install [Bun](https://bun.sh) 1.4, then from the root:

```bash
bun install
bun run dev
bun run lint
bun run check:format
bun run check:types
bun run test
bun run build
```

`bun install` also installs the git hooks. More in [workflow.md](./documentation/workflow.md).

## Rules that matter most

- Branch from `main` as `<type>/<what-it-does>`. Never commit to `main`. [Workflow](./documentation/workflow.md#branches).
- One line commits, `type(scope): summary`, no body or attribution lines. [Commits](./documentation/workflow.md#commits).
- One topic per pull request. Fill the template, get CI green. It is squash merged, and a merge deploys. [Pull requests](./documentation/workflow.md#pull-requests).
- One lowercase word per file, under 300 lines, no comments, no `any`. [Code style](./documentation/code.md).
- No key in the repository, no frame stored anywhere. [Security](./documentation/security.md).
- Say what is not verified.

## Feedback, bugs and security

Tried Ovr? Use the [feedback form](https://github.com/francogalfre/ovr/issues/new?template=feedback.yml). Something broken and reproducible? Use the bug report template. Issues are public: no keys, photos or private data. Report vulnerabilities privately, see [SECURITY.md](./SECURITY.md).

Be respectful and constructive. Harassment is not tolerated.
