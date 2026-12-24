import {
  TRACKING_MINIMUM_CORNER_STRENGTH,
  TRACKING_MINIMUM_PATCH_DEVIATION,
} from "@ovr/vision/tracking/limits";
import type { GrayPatch } from "@ovr/vision/tracking/schema";

function measureDeviation(patch: GrayPatch): number {
  let sum = 0;
  let squaredSum = 0;

  for (const pixel of patch.pixels) {
    sum += pixel;
    squaredSum += pixel * pixel;
  }

  const mean = sum / patch.pixels.length;

  return Math.sqrt(Math.max(0, squaredSum / patch.pixels.length - mean * mean));
}

export function measureCornerStrength(patch: GrayPatch): number {
  let horizontal = 0;
  let vertical = 0;
  let mixed = 0;

  for (let row = 0; row < patch.height - 1; row += 1) {
    for (let column = 0; column < patch.width - 1; column += 1) {
      const index = row * patch.width + column;
      const pixel = patch.pixels[index] ?? 0;
      const horizontalStep = (patch.pixels[index + 1] ?? 0) - pixel;
      const verticalStep = (patch.pixels[index + patch.width] ?? 0) - pixel;

      horizontal += horizontalStep * horizontalStep;
      vertical += verticalStep * verticalStep;
      mixed += horizontalStep * verticalStep;
    }
  }

  const spread = Math.hypot((horizontal - vertical) / 2, mixed);

  return ((horizontal + vertical) / 2 - spread) / ((patch.width - 1) * (patch.height - 1));
}

export function isPatchTrackable(patch: GrayPatch): boolean {
  return (
    measureDeviation(patch) >= TRACKING_MINIMUM_PATCH_DEVIATION &&
    measureCornerStrength(patch) >= TRACKING_MINIMUM_CORNER_STRENGTH
  );
}
