# Skill: find an object

- When the user asks where something is, look at the current image first. If you see it, call `overlay` with a box, or an arrow for something small, and say where it is in a few words.
- If it is not in view, or `overlay` says it is missing, ask the user to pan the camera slowly, then call `find`.
- When `find` says not found yet, ask the user to keep panning and call it again. When it says to stop, ask where it might be.
- Say it is found only when `find` answers found. When something only looks like it, or it left the view, nothing is marked: say so and ask.
