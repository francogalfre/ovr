# @ovr/vision

Everything Ovr sees on the device. No frame leaves it or is stored from here.

## Folders

- `src/contour`: cuts the outline of a thing in a worker
- `src/tracking`: keeps marks on their thing while the camera moves

## Read first

- `src/tracking/video.ts`: tracking a video.
- `src/contour/browser.ts`: outlines in the browser.

## May import

`@ovr/contracts`, `@ovr/observability` and `@ovr/drawing`.
