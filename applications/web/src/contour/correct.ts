import { MINIMUM_RECUT_GAIN_RATIO } from "@/contour/limits";
import { cutFromRing } from "@/contour/recut";
import type { PixelImage, Position, Probability } from "@/contour/schema";
import { scoreRing } from "@/contour/score";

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
