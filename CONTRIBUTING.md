# Contributing

The source of truth is [documentation/](./documentation/). Start with [workflow.md](./documentation/workflow.md), [engineering.md](./documentation/engineering.md) and [code.md](./documentation/code.md).

## Setup

1. Install Bun 1.4.
2. `bun install` (also installs the git hooks)
3. `bun run dev`. No environment variables are needed: you paste your own Gemini or OpenAI key in the app.

## Branch and pull request flow

- Branch from `main` as `<type>/<what-it-does>`, for example `feature/camera-preview`. Types: `feature`, `fix`, `refactor`, `documentation`, `chore`, `ci`, `test`, `perf`, `build`, `revert`.
- Never commit or push to `main`.
- One topic per pull request. Fill the template, link the issue, get CI green and at least one review.
- Pull requests are squash merged.

## Commits

One line, no body, no footer: `type(scope): summary`, lowercase and imperative. Example: `fix(web): stop the camera when the preview closes`. Pull request descriptions carry no co-author or tool attribution line.

## Checks

Run from the root before opening a pull request:

```bash
bun run lint
bun run check:format
bun run check:types
bun run test
bun run build
```

## Feedback and bugs

Tried Ovr? Use the [feedback form](https://github.com/francogalfre/ovr/issues/new?template=feedback.yml). Something broken and reproducible? Use the bug report template. Issues are public: no keys, photos or private data.

## Security

Report vulnerabilities privately, see [SECURITY.md](./SECURITY.md).

## Conduct

Be respectful and constructive; harassment is not tolerated.
