@../.agents/AGENTS.md
@../.agents/MEMORY.md

# Claude Code notes

- Rules in `.claude/rules/`, skills in `.claude/skills/` and subagents in `.claude/agents/` are symlinks into `.agents/`. Edit the files in `.agents/`, never the symlinks.
- Read `documentation/context.md`, `product.md`, `agent.md`, `security.md` and `design.md` on demand. They are not imported here to keep context small.
- Before reporting a change as done, run the `reviewer` subagent on the diff.
- Subagents get a self-contained brief: owned paths, the docs to read first, done criteria, and the instruction to run format, lint, types and tests before reporting.
- Before finishing, add what the next agent needs to `.agents/MEMORY.md`.

@../documentation/code.md
@../documentation/engineering.md
@../documentation/workflow.md
