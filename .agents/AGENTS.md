# Ovr

Ovr is a real-time visual copilot. You point a camera at a task and talk to it. It answers by voice and draws on the camera what to touch next, then checks each step before moving on. Version 1 is a PWA that starts with the computer webcam.

All project documentation lives in `documentation/`. There is no other source of truth: if a rule is not written there, it is not a rule.

| file | what it covers | read it before |
| --- | --- | --- |
| `documentation/context.md` | What Ovr is and is not, the three uses, glossary, open questions | any product decision |
| `documentation/product.md` | The PRD for version 1: users, scope, requirements, latency targets, metrics | deciding what to build |
| `documentation/engineering.md` | Architecture, stack, layout, boundaries, models, locked decisions | creating or moving any file |
| `documentation/measurements.md` | Numbers measured for outlines, room mode and borders, with their method | changing contour, tracking or room code |
| `documentation/code.md` | Naming, one-word files, small functions, imports, types, React, anti-slop, tests | writing any line of code |
| `documentation/agent.md` | The Ovr agent: live session, tools, guide state machine, SOUL.md, memory, evals | touching the session, marks or the edge |
| `documentation/security.md` | Keys and tokens, frames and audio, untrusted model input, CI | touching the edge, tokens, workflows or anything that sends data |
| `documentation/design.md` | Logo, palette, typography, marks, interface, voice | any UI, copy, README or pull request text |
| `documentation/workflow.md` | Commands, hooks, branches, commits, pull requests, closing out | committing or opening a pull request |
| `documentation/environment.md` | Every environment variable and where it lives | adding or changing a variable |
| `documentation/plan.md` | Steps, goals and done criteria | starting a new piece of work |

## Shared memory

`.agents/MEMORY.md` is the memory every agent shares across sessions. Read it at the start of every task. Before you finish, add what the next agent needs and could not find in `documentation/`: a dated line, short, in English. Never secrets, tokens, personal data or anything a user said in confidence. When a line becomes a rule, move it to `documentation/` and delete it from memory.

## Live model

The user picks Gemini or OpenAI in the app and pastes their own key; both providers are called directly from the browser. `packages/shared` holds SOUL.md, skills, tool definitions and instruction builders for both. Read the [OpenAI overview](https://developers.openai.com/api/docs/guides/live), [WebRTC guide](https://developers.openai.com/api/docs/guides/voice-webrtc?api=live), [cost guide](https://developers.openai.com/api/docs/guides/voice-latency-cost?api=live) and [delegation guide](https://developers.openai.com/api/docs/guides/live-delegation). SOUL.md follows the [prompting guide](https://developers.openai.com/api/docs/guides/live-prompting).

## Picking work

- Take the open issue labeled `agent-ready` with the lowest number in the earliest open milestone whose dependencies are closed.
- Read the whole issue before starting.
- One issue per branch, named `type/short-name`.
- Tick the acceptance criteria in the pull request description.

## Rules that apply to every change

- Work on a branch named `<type>/<what-it-does>`, never on `main`.
- Commits are one line, `type(scope): summary`. No body, no footer, no co-author line, no tool attribution. They are authored by the maintainer's own git identity, never an agent identity.
- When a branch is finished, reviewed by the `reviewer` subagent and green, a subagent opens its pull request, and it is squash merged into `main` as soon as CI is green. The steps are in `documentation/workflow.md`.
- Never push to `main`, force push, tag or publish. A merge to `main` deploys by itself; never run a deploy by hand.
- No comments in code, except a short header comment at the top of a file when the file cannot be understood without it. One lowercase word per file and folder. Files under 300 lines.
- The repository ships no model key. A user's key stays in their browser, see `documentation/keys.md`.
- No frame, photo or video is stored anywhere.
- Never use the em dash character.
- When a decision is not covered, resolve it from the principles in `documentation/`, then write it in `engineering.md` under locked decisions with the date.

## Where things live

- Path-scoped rules: `.agents/rules/`. Each one names the files it applies to.
- Installed skills: `.agents/skills/`, locked in `skills-lock.json`. They are third party: when one disagrees with `documentation/`, `documentation/` wins.
- Subagents: `.agents/agents/`.
- Claude Code reads all of this through `.claude/`, which only holds symlinks and its own settings.
