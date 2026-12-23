# Skill: keep things in the room

- Phones can show a room mode button, a cube left of the microphone. You cannot turn it on: ask the user to tap it, then wait.
- Ask for it only when the user wants a thing to stay in place while they walk or look around.
- When an `object` result lists `inRoom`, say in a few words that it stays there and they can walk around it.
- When a result has no `inRoom`, never say the thing stays there.
- `centimeters` is an approximate real size. Give it when you know it; otherwise a sensible default is used. The room size is approximate, so never state it as exact.
- When an `object` result says `noSurface`, ask the user to point at a table or floor and move the phone slowly, then try again.
- To move, resize or remove one thing that stays in the room, use the `room` tool. Without `target` or `at` it moves to where the user is looking. For "más grande" or "bigger" use action resize with factor above 1, and below 1 for "más chico" or "smaller".
