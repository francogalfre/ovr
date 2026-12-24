import { cleanMask } from "@ovr/vision/contour/clean";
import { TRIMAP_BAND_RATIO } from "@ovr/vision/contour/limits";
import { keepPieceAt } from "@ovr/vision/contour/piece";
import type { PixelImage, Position, Probability } from "@ovr/vision/contour/schema";
import { segmentObject } from "@ovr/vision/contour/segment";
import { simplifyRing } from "@ovr/vision/contour/simplify";
import { traceBoundary } from "@ovr/vision/contour/trace";
import { buildTrimap, CERTAIN_INSIDE } from "@ovr/vision/contour/trimap";

export function findInnerPoint(seed: readonly Position[], width: number, height: number): Position {
  const covered = buildTrimap(seed, width, height, 0);
  const middle = {
    x: seed.reduce((sum, corner) => sum + corner.x, 0) / seed.length,
    y: seed.reduce((sum, corner) => sum + corner.y, 0) / seed.length,
  };
  let nearest = middle;
  let shortest = Number.POSITIVE_INFINITY;

  for (let pixel = 0; pixel < covered.length; pixel += 1) {
    const x = (pixel % width) + 0.5;
    const y = Math.floor(pixel / width) + 0.5;
    const distance = Math.hypot(x - middle.x, y - middle.y);

    if (covered[pixel] === CERTAIN_INSIDE && distance < shortest) {
      nearest = { x, y };
      shortest = distance;
    }
  }

  return nearest;
}

export function cutFromRing(
  image: PixelImage,
  seed: readonly Position[],
  prior: Probability | null,
): Position[] | null {
  const { width, height } = image;
  const point = findInnerPoint(seed, width, height);
  const trimap = buildTrimap(seed, width, height, TRIMAP_BAND_RATIO);
  const box = { left: 0, top: 0, right: width, bottom: height };
  const mask = segmentObject({ image, box, point, prior, trimap });

  if (mask === null) {
    return null;
  }

  const tidy = keepPieceAt(cleanMask(mask), point);

  return tidy === null ? null : simplifyRing(traceBoundary(tidy));
}
