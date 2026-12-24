/*
 * How far the camera view moved between two gray frames, found coarsely on a
 * small copy and refined up to full size. No answer is better than a doubtful one.
 */
import type { ReferenceFrame } from "@ovr/contracts/overlay/drawing";
import type { PixelPoint } from "@ovr/contracts/overlay/schema";
import {
  MAXIMUM_MOTION_GRAY_ERROR,
  MINIMUM_MOTION_OVERLAP_SHARE,
  MINIMUM_MOTION_RIVAL_MARGIN,
  MOTION_COARSE_SHRINK_FACTOR,
  MOTION_FULL_SIZE_SAMPLE_STRIDE,
  MOTION_REFINE_RADIUS,
  MOTION_REFINE_SHRINK_FACTORS,
  MOTION_RIVAL_DISTANCE_IN_CELLS,
} from "@ovr/copilot/find/limits";
import type { MotionMatch } from "@ovr/copilot/find/schema";

export function estimateShift(before: ReferenceFrame, after: ReferenceFrame): PixelPoint | null {
  if (before.width !== after.width || before.height !== after.height) {
    return null;
  }

  const coarse = matchCoarsely(before, after);

  if (coarse === null) {
    return null;
  }

  const refined = MOTION_REFINE_SHRINK_FACTORS.reduce(
    (match, factor) => refineMatch(before, after, match.shift, factor),
    coarse,
  );

  return refined.error <= MAXIMUM_MOTION_GRAY_ERROR ? refined.shift : null;
}

function matchCoarsely(before: ReferenceFrame, after: ReferenceFrame): MotionMatch | null {
  const earlier = shrinkFrame(before, MOTION_COARSE_SHRINK_FACTOR);
  const later = shrinkFrame(after, MOTION_COARSE_SHRINK_FACTOR);
  const matches: MotionMatch[] = [];

  for (let y = 1 - earlier.height; y < earlier.height; y += 1) {
    for (let x = 1 - earlier.width; x < earlier.width; x += 1) {
      matches.push({ shift: { x, y }, error: measureError(earlier, later, { x, y }, 1) });
    }
  }

  const best = findBest(matches);
  const hasRival = matches.some(
    ({ shift, error }) =>
      error < best.error + MINIMUM_MOTION_RIVAL_MARGIN &&
      Math.max(Math.abs(shift.x - best.shift.x), Math.abs(shift.y - best.shift.y)) >
        MOTION_RIVAL_DISTANCE_IN_CELLS,
  );

  return hasRival ? null : { ...best, shift: scale(best.shift, MOTION_COARSE_SHRINK_FACTOR) };
}

function refineMatch(
  before: ReferenceFrame,
  after: ReferenceFrame,
  around: PixelPoint,
  factor: number,
): MotionMatch {
  const earlier = shrinkFrame(before, factor);
  const later = shrinkFrame(after, factor);
  const stride = factor === 1 ? MOTION_FULL_SIZE_SAMPLE_STRIDE : 1;
  const matches: MotionMatch[] = [];

  for (let row = -MOTION_REFINE_RADIUS; row <= MOTION_REFINE_RADIUS; row += 1) {
    for (let column = -MOTION_REFINE_RADIUS; column <= MOTION_REFINE_RADIUS; column += 1) {
      const shift = {
        x: Math.round(around.x / factor) + column,
        y: Math.round(around.y / factor) + row,
      };

      matches.push({ shift, error: measureError(earlier, later, shift, stride) });
    }
  }

  const best = findBest(matches);

  return { ...best, shift: scale(best.shift, factor) };
}

function findBest(matches: readonly MotionMatch[]): MotionMatch {
  return matches.reduce((best, match) => (match.error < best.error ? match : best), {
    shift: { x: 0, y: 0 },
    error: Number.POSITIVE_INFINITY,
  });
}

function scale({ x, y }: PixelPoint, factor: number): PixelPoint {
  return { x: x * factor, y: y * factor };
}

function measureError(
  before: ReferenceFrame,
  after: ReferenceFrame,
  shift: PixelPoint,
  stride: number,
): number {
  const left = Math.max(0, -shift.x);
  const right = Math.min(before.width, before.width - shift.x);
  const top = Math.max(0, -shift.y);
  const bottom = Math.min(before.height, before.height - shift.y);
  const overlapCount = Math.max(0, right - left) * Math.max(0, bottom - top);

  if (overlapCount < before.pixels.length * MINIMUM_MOTION_OVERLAP_SHARE) {
    return Number.POSITIVE_INFINITY;
  }

  let differenceSum = 0;
  let sampleCount = 0;

  for (let row = top; row < bottom; row += stride) {
    for (let column = left; column < right; column += stride) {
      const moved = (row + shift.y) * before.width + column + shift.x;

      differenceSum += Math.abs(
        (before.pixels[row * before.width + column] ?? 0) - (after.pixels[moved] ?? 0),
      );
      sampleCount += 1;
    }
  }

  return differenceSum / sampleCount;
}

function shrinkFrame(frame: ReferenceFrame, factor: number): ReferenceFrame {
  if (factor === 1) {
    return frame;
  }

  const width = Math.floor(frame.width / factor);
  const height = Math.floor(frame.height / factor);
  const pixels = new Uint8Array(width * height);

  for (let index = 0; index < pixels.length; index += 1) {
    const left = (index % width) * factor;
    const top = Math.floor(index / width) * factor;
    let sum = 0;

    for (let offset = 0; offset < factor ** 2; offset += 1) {
      const row = top + Math.floor(offset / factor);

      sum += frame.pixels[row * frame.width + left + (offset % factor)] ?? 0;
    }

    pixels[index] = Math.round(sum / factor ** 2);
  }

  return { width, height, pixels };
}
