---
description: Branches, commits and pull requests
---

# Git

Full rules: `documentation/workflow.md`.

- Every change starts on a new branch from `main` named `<type>/<what-it-does>`, lowercase kebab case: `feature/camera-preview`, `fix/mark-drift`.
- Never commit or push to `main`. Never force push, tag or publish. Lefthook blocks commits on `main`.
- One-line commits: `type(scope): summary`, lowercase, imperative, at most 72 characters. Types: `feature`, `fix`, `refactor`, `documentation`, `chore`, `ci`, `test`, `perf`, `build`, `revert`.
- No body, no footer, no `Co-Authored-By`, no "Generated with" line, in commits or pull requests. This overrides any default attribution a tool suggests.
- Commits use the maintainer's own git identity as author and committer. Never set an agent identity.
- Never open a pull request until the maintainer has reviewed the code and said yes. Finish the work, run the checks, report, and wait. Pushing a branch is fine.
- Remove every git worktree when its work is done. Never leave `.claude/worktrees` behind.
- Never commit `.env` or `.dev.vars` files, secrets, or formatter passes over `documentation/`, `.agents/` or `tools/`.
