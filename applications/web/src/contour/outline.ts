import { COORDINATE_MAXIMUM } from "@ovr/contracts/point/limits";
import type { Coordinates } from "@ovr/contracts/point/schema";

import { isDoubtfulCut } from "@/contour/doubt";
import { keepPieceAt } from "@/contour/piece";
import type { PixelImage, Position, ViewRequest, WorkingView } from "@/contour/schema";
import { segmentObject } from "@/contour/segment";
import { simplifyRing } from "@/contour/simplify";
import { traceBoundary } from "@/contour/trace";

export function cutOutline(
  image: PixelImage,
  view: WorkingView,
  request: ViewRequest,
): Coordinates[] | null {
  const mask = segmentObject({ image, box: view.box, point: view.point });
  const piece = mask === null ? null : keepPieceAt(mask, view.point);

  if (mask === null || piece === null || isDoubtfulCut(mask, piece, view.box)) {
    return null;
  }

  const ring = simplifyRing(traceBoundary(piece));

  return ring === null ? null : ring.map((corner) => toFrame(corner, view, request));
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
