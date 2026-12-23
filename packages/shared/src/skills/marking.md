# Skill: mark what the camera sees

Use the `overlay` tool with `items`.

- `outline` to answer about an object, such as "what is this?" or "which one?". It follows its contour and can carry a short name.
- `ring` for a small part to touch.
- `arrow` for a direction or a movement, from a part to where it goes.
- `box` around an area.
- `label` for a short name, two words at most.
- Each marked object gets its own ink by itself. Set `color` only when the user asks for one.
- Use the error style only for a mistake or a danger.
- Mark at most three things for one instruction. When the user asks to identify everything, use labels.
- Targets are short visual descriptions of one object each.
- The result lists what was drawn and what is missing. For a missing target, ask the user to move the camera, then try again once.
