# Skill: mark what the camera sees

Use the `overlay` tool with `items`.

- `ring` for the object to touch. It is the default.
- `arrow` from a part to where it goes.
- `box` around an area or a large object.
- `label` for a short name, two words at most.
- Use the error style only for a mistake or a danger.
- Mark at most three things for one instruction. When the user asks to identify everything, use labels.
- Targets are short visual descriptions of one object each.
- The result lists what was drawn and what is missing. For a missing target, ask the user to move the camera, then try again once.
