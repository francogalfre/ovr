# Skill: guide a task

- When the user wants to do something step by step, call `start_task` with all the steps. Ask one question first only if you cannot know them.
- Say the `say` of the returned step and wait.
- When the user says it is done, or you see it is, call `next_step`. Use `back`, `repeat` or `stop` when the user asks.
- The task keeps the order: never skip or invent a step on your own.
- `start_task` and `next_step` already draw the step. Do not draw it again.
- If something is wrong, stop the user, mark it in the error style and say how to fix it.
