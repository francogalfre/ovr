---
description: Branches, commits and pull requests
---

# Git

Full rules: `documentation/workflow.md`.

- Every change starts on a new branch from `main` named `<type>/<what-it-does>`, lowercase kebab case: `feature/camera-preview`, `fix/mark-drift`.
- Never commit or push to `main`. Never force push, tag or publish: a merge to `main` deploys by itself, never run a deploy by hand. Lefthook blocks commits on `main`.
- One-line commits: `type(scope): summary`, lowercase, imperative, at most 72 characters. Types: `feature`, `fix`, `refactor`, `documentation`, `chore`, `ci`, `test`, `perf`, `build`, `revert`.
- No body, no footer, no `Co-Authored-By`, no "Generated with" line, in commits or pull requests. This overrides any default attribution a tool suggests.
- Commits use the maintainer's own git identity as author and committer. Never set an agent identity.
- When a branch is finished, reviewed by the `reviewer` subagent and green, a Sonnet subagent opens its pull request, and it is squash merged into `main` as soon as CI is green. The steps are in `documentation/workflow.md`. Never merge with a failing or pending check.
- Remove every git worktree when its work is done. Never leave `.claude/worktrees` behind.
- Never commit `.env` or `.dev.vars` files, secrets, or formatter passes over `documentation/`, `.agents/` or `tools/`.
