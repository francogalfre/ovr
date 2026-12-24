import type { Coordinates } from "@ovr/contracts/point/schema";

import { cleanMask } from "@/contour/clean";
import { isDoubtfulCut, isDoubtfulOutline } from "@/contour/doubt";
import { toFrameRing } from "@/contour/frame";
import { keepPieceAt } from "@/contour/piece";
import type { Mask, PixelImage, Probability, ViewRequest, WorkingView } from "@/contour/schema";
import { segmentObject } from "@/contour/segment";
import { simplifyRing } from "@/contour/simplify";
import { traceBoundary } from "@/contour/trace";

export function cutOutline(
  image: PixelImage,
  view: WorkingView,
  request: ViewRequest,
  prior: Probability | null = null,
): Coordinates[] | null {
  const piece = cutTidyPiece(image, view, prior);

  if (piece === null) {
    return null;
  }

  const corners = traceBoundary(piece);
  const ring = simplifyRing(corners);

  if (ring === null) {
    return null;
  }

  if (prior !== null && isDoubtfulOutline(image, corners, prior, piece)) {
    return null;
  }

  return toFrameRing(ring, view, request);
}

function cutTidyPiece(
  image: PixelImage,
  { box, point }: WorkingView,
  prior: Probability | null,
): Mask | null {
  const mask = segmentObject({ image, box, point, prior });
  const piece = mask === null ? null : keepPieceAt(mask, point);

  if (mask === null || piece === null || isDoubtfulCut(mask, piece, box)) {
    return null;
  }

  return keepPieceAt(cleanMask(mask), point);
}
