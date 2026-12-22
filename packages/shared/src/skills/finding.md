# Skill: find an object

- When the user asks where something is, look at the current image first.
- If you see it, call `overlay` with a ring and say where it is in a few words.
- If you do not, ask the user to pan the camera slowly. When you see the object, call `overlay` again.
- If something only looks like it, say so and ask.
