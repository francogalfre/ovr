# @ovr/drawing

Everything Ovr draws on the camera.

## Folders

- `src/overlay`: marks, freeform figures and the marks canvas
- `src/diagram, library, screen, sketch`: diagrams, ready pictures and sketches
- `src/solid, object`: 3D objects
- `src/hands`: the ghost hands
- `src/room, frame`: room mode logic and camera frames

## Read first

- `src/overlay/tool.ts`: how a mark is made.
- `src/overlay/canvas.tsx`: the canvas that paints them.

## May import

`@ovr/contracts`, `@ovr/observability`, `@ovr/shared` and `@ovr/live`. Never `@ovr/vision`.
