import type { ReferenceFrame } from "@ovr/contracts/overlay/drawing";
import type { PixelPoint } from "@ovr/contracts/overlay/schema";

import {
  MAXIMUM_MOTION_GRAY_ERROR,
  MINIMUM_MOTION_OVERLAP_SHARE,
  MOTION_SHRINK_FACTOR,
} from "@/find/limits";

export function estimateShift(before: ReferenceFrame, after: ReferenceFrame): PixelPoint | null {
  if (before.width !== after.width || before.height !== after.height) {
    return null;
  }

  const earlier = shrinkFrame(before);
  const later = shrinkFrame(after);
  let best: PixelPoint | null = null;
  let bestError = MAXIMUM_MOTION_GRAY_ERROR;

  for (let y = 1 - earlier.height; y < earlier.height; y += 1) {
    for (let x = 1 - earlier.width; x < earlier.width; x += 1) {
      const error = measureError(earlier, later, { x, y });

      if (error < bestError) {
        bestError = error;
        best = { x: x * MOTION_SHRINK_FACTOR, y: y * MOTION_SHRINK_FACTOR };
      }
    }
  }

  return best;
}

function measureError(before: ReferenceFrame, after: ReferenceFrame, shift: PixelPoint): number {
  const left = Math.max(0, -shift.x);
  const right = Math.min(before.width, before.width - shift.x);
  const top = Math.max(0, -shift.y);
  const bottom = Math.min(before.height, before.height - shift.y);
  const overlapCount = (right - left) * (bottom - top);

  if (overlapCount < before.pixels.length * MINIMUM_MOTION_OVERLAP_SHARE) {
    return Number.POSITIVE_INFINITY;
  }

  let differenceSum = 0;

  for (let row = top; row < bottom; row += 1) {
    for (let column = left; column < right; column += 1) {
      const moved = (row + shift.y) * before.width + column + shift.x;

      differenceSum += Math.abs(
        (before.pixels[row * before.width + column] ?? 0) - (after.pixels[moved] ?? 0),
      );
    }
  }

  return differenceSum / overlapCount;
}

function shrinkFrame({ pixels, width, height }: ReferenceFrame): ReferenceFrame {
  const shrunkWidth = Math.floor(width / MOTION_SHRINK_FACTOR);
  const shrunkHeight = Math.floor(height / MOTION_SHRINK_FACTOR);
  const shrunk = new Uint8Array(shrunkWidth * shrunkHeight);

  for (let index = 0; index < shrunk.length; index += 1) {
    const left = (index % shrunkWidth) * MOTION_SHRINK_FACTOR;
    const top = Math.floor(index / shrunkWidth) * MOTION_SHRINK_FACTOR;
    let sum = 0;

    for (let offset = 0; offset < MOTION_SHRINK_FACTOR ** 2; offset += 1) {
      const row = top + Math.floor(offset / MOTION_SHRINK_FACTOR);

      sum += pixels[row * width + left + (offset % MOTION_SHRINK_FACTOR)] ?? 0;
    }

    shrunk[index] = Math.round(sum / MOTION_SHRINK_FACTOR ** 2);
  }

  return { width: shrunkWidth, height: shrunkHeight, pixels: shrunk };
}
