import type { PixelPoint } from "@ovr/contracts/overlay/schema";

import {
  TRACKING_WIDE_SEARCH_AMBIGUITY_MARGIN,
  TRACKING_WIDE_SEARCH_REFINE_RADIUS_IN_PIXELS,
  TRACKING_WIDE_SEARCH_SHRINK_FACTOR,
} from "@ovr/vision/tracking/limits";
import { findGrayPatchInFrame, preparePatch, scorePatchAt } from "@ovr/vision/tracking/match";
import type { GrayFrame, GrayPatch, PatchMatch, PreparedPatch } from "@ovr/vision/tracking/schema";

function averageBlock(frame: GrayFrame, left: number, top: number, size: number): number {
  let sum = 0;

  for (let row = top; row < top + size; row += 1) {
    for (let column = left; column < left + size; column += 1) {
      sum += frame.pixels[row * frame.width + column] ?? 0;
    }
  }

  return Math.round(sum / (size * size));
}

export function shrinkGrayFrame(frame: GrayFrame): GrayFrame {
  const factor = TRACKING_WIDE_SEARCH_SHRINK_FACTOR;
  const width = Math.floor(frame.width / factor);
  const height = Math.floor(frame.height / factor);
  const pixels = new Uint8Array(width * height);

  for (let index = 0; index < pixels.length; index += 1) {
    const left = (index % width) * factor;
    const top = Math.floor(index / width) * factor;

    pixels[index] = averageBlock(frame, left, top, factor);
  }

  return { width, height, pixels };
}

function scoreEveryPosition(frame: GrayFrame, prepared: PreparedPatch): PatchMatch[] {
  const halfWidth = Math.floor(prepared.width / 2);
  const halfHeight = Math.floor(prepared.height / 2);
  const matches: PatchMatch[] = [];

  for (let y = halfHeight; y <= frame.height - prepared.height + halfHeight; y += 1) {
    for (let x = halfWidth; x <= frame.width - prepared.width + halfWidth; x += 1) {
      const center = { x, y };

      matches.push({ center, confidence: scorePatchAt(frame, prepared, center) });
    }
  }

  return matches;
}

function isFarFrom(first: PixelPoint, second: PixelPoint, distance: number): boolean {
  return Math.abs(first.x - second.x) > distance || Math.abs(first.y - second.y) > distance;
}

function findUnambiguousMatch(matches: PatchMatch[], patchWidth: number): PatchMatch | null {
  let best: PatchMatch | null = null;

  for (const match of matches) {
    if (best === null || match.confidence > best.confidence) {
      best = match;
    }
  }

  if (best === null) {
    return null;
  }

  const { center, confidence } = best;
  const hasRival = matches.some(
    (match) =>
      match.confidence > confidence - TRACKING_WIDE_SEARCH_AMBIGUITY_MARGIN &&
      isFarFrom(match.center, center, patchWidth / 2),
  );

  return hasRival ? null : best;
}

export function findGrayPatchAnywhere(
  frame: GrayFrame,
  smallFrame: GrayFrame,
  patch: GrayPatch,
): PatchMatch | null {
  const smallPatch = shrinkGrayFrame(patch);
  const matches = scoreEveryPosition(smallFrame, preparePatch(smallPatch, 1));
  const rough = findUnambiguousMatch(matches, smallPatch.width);

  if (rough === null) {
    return null;
  }

  const expectedCenter = {
    x: rough.center.x * TRACKING_WIDE_SEARCH_SHRINK_FACTOR,
    y: rough.center.y * TRACKING_WIDE_SEARCH_SHRINK_FACTOR,
  };

  return findGrayPatchInFrame(
    frame,
    patch,
    expectedCenter,
    TRACKING_WIDE_SEARCH_REFINE_RADIUS_IN_PIXELS,
  );
}
