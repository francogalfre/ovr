import { COORDINATE_MAXIMUM } from "@ovr/contracts/point/limits";
import type { Coordinates } from "@ovr/contracts/point/schema";

import { cleanMask } from "@/contour/clean";
import { isDoubtfulCut } from "@/contour/doubt";
import { keepPieceAt } from "@/contour/piece";
import type {
  Mask,
  PixelImage,
  Position,
  Probability,
  ViewRequest,
  WorkingView,
} from "@/contour/schema";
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
  const ring = piece === null ? null : simplifyRing(traceBoundary(piece));

  return ring === null ? null : ring.map((corner) => toFrame(corner, view, request));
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

function toFrame(corner: Position, view: WorkingView, request: ViewRequest): Coordinates {
  const { crop, width, height } = view;
  const x = crop.left + (corner.x * (crop.right - crop.left)) / width;
  const y = crop.top + (corner.y * (crop.bottom - crop.top)) / height;

  return [
    Math.round((y / request.imageHeight) * COORDINATE_MAXIMUM),
    Math.round((x / request.imageWidth) * COORDINATE_MAXIMUM),
  ];
}
