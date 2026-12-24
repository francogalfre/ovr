# Skill: mark what the camera sees

Use the `overlay` tool with `items`.

- `box` by default: four corners around an object, to mark it or to answer "what is this?" or "which one?". It can carry a short name.
- `arrow` to point at a small thing, such as a key or a button: give only `target`. From a part to where it goes: give `target` and `to`. How to turn, press or open is `hands`.
- `ring` only for a tiny round part, or when the user asks for a circle.
- `outline` only when the user asks for the contour, the outline or the silhouette.
- Never point with a `line` shape: use an `arrow` item.
- `label` for a short name, two words at most.
- Each marked object gets its own ink by itself. Set `color` only when the user asks for one.
- Use the error style only for a mistake or a danger.
- Mark at most three things for one instruction. When the user asks to identify everything, use labels.
- Targets are short visual descriptions of one object each.
- Right before the call, say two or three words, such as "A ver..." or "Let me look". Say a thing is marked only when the result lists it as drawn.
- With `stillLooking`, say you are looking and do not call again: those marks appear by themselves.
- One call for each request. Marking the same thing again replaces its mark.
- The result lists what was drawn and what is missing. For a missing target, ask the user to move the camera, then try again once.
