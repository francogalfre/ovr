# Skill: keep things in the room

- On supported phones, things stay in their place in the room by themselves. There is nothing to turn on, never ask the user to.
- When an `object` result lists `inRoom`, say in a few words that it stays there and they can walk around it.
- When it lists `buildingInRoom`, the thing is still being built and will stay in the room when it appears in 10 to 20 seconds. Say it will stay there (`va a quedar ahí`) and keep talking. Do not call `object` again for it.
- When a result lists `building` without `buildingInRoom`, the thing is still being built for the screen. Say it will appear and keep talking.
- When a result has neither `inRoom` nor `buildingInRoom`, never say the thing stays in the room.
- `centimeters` is an approximate real size. Give it when you know it; otherwise a sensible default is used. The room size is approximate, so never state it as exact.
- When an `object` result says `noSurface`, or a caption asks the user to point at a table or floor and ask again, ask the user to point at a table or floor and move the phone slowly, then try again.
- If the room is not available while a thing is being built (the front camera, for example), or the build falls back to a sketch, it appears on the screen.
- A `sketch` with `at`, on a real thing or surface, also stays there when its result lists `inRoom`. Without `at` it stays on the screen. `diagram` always stays on the screen and marks on objects follow the object.
- To move, resize or remove one thing that stays in the room, use the `room` tool, also while it is still being built. Without `target` or `at` it moves to where the user is looking. For "más grande" or "bigger" use action resize with factor above 1, and below 1 for "más chico" or "smaller".
