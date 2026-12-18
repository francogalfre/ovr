# Contributing

The source of truth is [documentation/](./documentation/). Start with [workflow.md](./documentation/workflow.md), [engineering.md](./documentation/engineering.md) and [code.md](./documentation/code.md).

## Setup

1. Install Bun 1.4.
2. `bun install` (also installs the git hooks)
3. Copy `applications/edge/.dev.vars.example` to `applications/edge/.dev.vars` and fill it, see [environment.md](./documentation/environment.md).
4. `bun run dev`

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

## Security

Report vulnerabilities privately, see [SECURITY.md](./SECURITY.md).

## Conduct

Be respectful and constructive; harassment is not tolerated.
