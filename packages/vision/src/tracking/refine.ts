import type { PixelPoint } from "@ovr/contracts/overlay/schema";

import { preparePatch, scorePatchAt } from "@ovr/vision/tracking/match";
import type { GrayFrame, GrayPatch } from "@ovr/vision/tracking/schema";

function findPeakOffset(before: number, peak: number, after: number): number {
  const curve = before - 2 * peak + after;

  return Number.isFinite(curve) && curve < 0
    ? Math.min(0.5, Math.max(-0.5, (before - after) / (2 * curve)))
    : 0;
}

export function refinePeak(frame: GrayFrame, patch: GrayPatch, center: PixelPoint): PixelPoint {
  const prepared = preparePatch(patch, 1);
  const score = (x: number, y: number): number =>
    scorePatchAt(frame, prepared, { x: center.x + x, y: center.y + y });
  const peak = score(0, 0);

  return {
    x: center.x + findPeakOffset(score(-1, 0), peak, score(1, 0)),
    y: center.y + findPeakOffset(score(0, -1), peak, score(0, 1)),
  };
}
