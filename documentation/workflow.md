# Workflow

How to run, check and ship a change. Architecture lives in [engineering.md](./engineering.md), code rules in [code.md](./code.md), security in [security.md](./security.md), the roadmap in [plan.md](./plan.md).

## Commands

Run from the repository root.

| command | what it does |
| --- | --- |
| `bun install` | Install every workspace and the git hooks |
| `bun run dev` | Start the web app and the Worker together |
| `bun run lint` | Oxlint with warnings as errors and the anti-slop plugin |
| `bun run format` | Oxfmt, write in place |
| `bun run check:format` | Oxfmt in check mode |
| `bun run check:types` | TypeScript across every workspace |
| `bun run test` | `bun test` across every workspace |
| `bun run build` | Build the web app and dry run the Worker deploy |

## Local setup

1. Install Bun 1.4.
2. `bun install`. The `prepare` script runs `lefthook install`, which sets up the git hooks.
3. `bun run dev`, then open `http://localhost:5173`, paste your own Gemini or OpenAI key and allow the camera. No environment variables are needed, see [environment.md](./environment.md).

## Git hooks

Lefthook runs on every commit and push. Never bypass it with `--no-verify`.

- **pre-commit**: blocks commits on `main`; Oxfmt and Oxlint on staged files; rejects files over 300 lines; rejects the em dash character.
- **commit-msg**: the message must be one line in the format below.
- **pre-push**: the branch name must match `<type>/<what-it-does>`.

## Branches

- Every change lives on a new branch from `main` named `<type>/<what-it-does>`, lowercase kebab case: `feature/camera-preview`, `fix/mark-drift`.
- Types: `feature`, `fix`, `refactor`, `documentation`, `chore`, `ci`, `test`, `perf`, `build`, `revert`.
- Never commit or push to `main`.
- Remove every git worktree when its work is done: `git worktree remove <path>`, then `git worktree prune`.

## Commits

- One line: `type(scope): summary`. Lowercase, imperative, no trailing period, at most 72 characters.
- Same types as branches. The scope is the app, the package or the area: `feature(web): show the webcam preview`.
- No body, no footer, no `Co-Authored-By`, no tool attribution.
- Commits are authored and committed by the maintainer's own git identity, never by an agent identity.
- Never commit a formatter pass over `documentation/`, `tools/` or `.agents/`.

## Pull requests

- Every finished branch gets one, without waiting for the maintainer. A Sonnet subagent opens it, and it is merged as soon as CI is green, so `main` always holds the latest finished work. Merging publishes it.
- Finished means: the checks in Closing out pass locally and the `reviewer` subagent's findings are resolved.
- The description explains what changed, why, how to verify it and what is not verified. It lists every issue: `Closes #n` only when all its acceptance criteria are met, `Part of #n` when some are still open.
- Merge only when every CI check is green and there are no conflicts. If a check fails, fix the branch or report it. Never bypass it.
- Small, one topic. Fill the [template](../.github/pull_request_template.md).
- The title is the squash commit, so it follows the commit format.
- No `Co-Authored-By` and no "Generated with" line in the description.
- Squash merge, then delete the branch.

## Deploy

A merge to `main` publishes: the `deploy` workflow runs the checks and deploys to production, see [deploy.md](./deploy.md). After a merge, look at that run. Never run a deploy by hand.

## Closing out a change

Before reporting a change as done:

1. `bun run lint`, `bun run check:format`, `bun run check:types` and `bun run test` pass from the root.
2. The rules in [code.md](./code.md) that the linter cannot see hold.
3. Documentation is updated in the same branch, and new decisions are dated in [engineering.md](./engineering.md).
4. Anything learned that the next agent needs goes in [`.agents/MEMORY.md`](../.agents/MEMORY.md).
5. Anything not verified is stated explicitly.
