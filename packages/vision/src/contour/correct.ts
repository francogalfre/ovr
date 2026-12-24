import type { Coordinates } from "@ovr/contracts/point/schema";

import { toWorkingRing } from "@ovr/vision/contour/frame";
import { MINIMUM_RECUT_GAIN_RATIO } from "@ovr/vision/contour/limits";
import { cutOutline } from "@ovr/vision/contour/outline";
import { cutFromRing } from "@ovr/vision/contour/recut";
import type {
  PixelImage,
  Position,
  Probability,
  ViewRequest,
  WorkingView,
} from "@ovr/vision/contour/schema";
import { scoreRing } from "@ovr/vision/contour/score";

export function correctRing(
  image: PixelImage,
  seed: readonly Position[],
  prior: Probability | null,
): Position[] | null {
  if (prior === null) {
    return null;
  }

  const ring = cutFromRing(image, seed, prior);

  if (ring === null) {
    return null;
  }

  const gain = scoreRing(image, ring, prior) - scoreRing(image, seed, prior);

  return gain > MINIMUM_RECUT_GAIN_RATIO ? ring : null;
}

export function correctBox(
  image: PixelImage,
  view: WorkingView,
  request: ViewRequest,
  seed: readonly Coordinates[],
  prior: Probability | null,
): Coordinates[] | null {
  if (prior === null) {
    return null;
  }

  const outline = cutOutline(image, view, request, prior);

  if (outline === null) {
    return null;
  }

  const oldRing = toWorkingRing(seed, view, request);
  const newRing = toWorkingRing(outline, view, request);
  const gain = scoreRing(image, newRing, prior) - scoreRing(image, oldRing, prior);

  return gain > MINIMUM_RECUT_GAIN_RATIO ? outline : null;
}
