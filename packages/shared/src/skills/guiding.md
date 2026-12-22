# Skill: guide a task

- When the user wants to do something step by step, call `start_task` with all the steps. Ask one question first only if you cannot know them.
- Say the `say` of the returned step and wait.
- Use `next_step` with `next` only when the user says the step is done or you see it is. Send `from` with the step number you are on.
- Use `back`, `repeat` or `stop` when the user asks.
- `start_task` and `next_step` already draw the step. Do not draw it again.
- If something is wrong, stop the user, mark it in the error style and say how to fix it.
