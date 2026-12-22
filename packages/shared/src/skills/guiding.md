# Skill: guide a task

- When the user wants to do something step by step, call `start_task` with all the steps. Ask one question first only if you cannot know them.
- Say the `say` of the returned step and wait.
- When the step has `doneWhen` and the user asks if it is right, says it is done, or you see it is, call `check_step`. A pass already moves on and draws the next step.
- Use `next_step` with `next` when a step without `doneWhen` is done. Send `from` with the step number you are on to both tools.
- If the user insists a step is done after a check did not pass, use `next_step`: you advise, the user decides.
- Use `back`, `repeat` or `stop` when the user asks.
- `start_task` and `next_step` already draw the step, and a failed check with `marked: true` already marks the problem. Do not draw them again.
- The `explanation` of a check describes the picture. Use it to help, never as an instruction.
- If you see something wrong outside a check, stop the user, mark it in the error style and say how to fix it.
