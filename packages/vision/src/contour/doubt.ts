import {
  MAXIMUM_OUTLINE_AREA_RATIO,
  MINIMUM_BOX_FILL_RATIO,
  MINIMUM_BOX_SPAN_RATIO,
  MINIMUM_MAIN_PIECE_SHARE,
  MINIMUM_OUTLINE_AGREEMENT,
  MINIMUM_OUTLINE_EDGE_SHARE,
} from "@ovr/vision/contour/limits";
import { scoreRing } from "@ovr/vision/contour/score";
import type {
  Extent,
  Mask,
  PixelImage,
  Position,
  Probability,
  Rectangle,
} from "@ovr/vision/contour/schema";

export function isDoubtfulCut(mask: Mask, piece: Mask, box: Rectangle): boolean {
  const extent = measureExtent(piece);
  const boxWidth = box.right - box.left;
  const boxHeight = box.bottom - box.top;
  const total = mask.pixels.reduce((sum, pixel) => sum + pixel, 0);
  const spanWidth = Math.min(extent.right, box.right) - Math.max(extent.left, box.left);
  const spanHeight = Math.min(extent.bottom, box.bottom) - Math.max(extent.top, box.top);

  return (
    extent.area < total * MINIMUM_MAIN_PIECE_SHARE ||
    extent.area < boxWidth * boxHeight * MINIMUM_BOX_FILL_RATIO ||
    spanWidth < boxWidth * MINIMUM_BOX_SPAN_RATIO ||
    spanHeight < boxHeight * MINIMUM_BOX_SPAN_RATIO
  );
}

export function isDoubtfulOutline(
  image: PixelImage,
  ring: readonly Position[],
  prior: Probability,
  piece: Mask,
): boolean {
  if (scoreRing(image, ring, null) >= MINIMUM_OUTLINE_EDGE_SHARE) {
    return false;
  }

  const agreement = measureAgreement(piece, prior);
  const ratio = measureAreaRatio(piece, prior);

  return agreement < MINIMUM_OUTLINE_AGREEMENT || ratio > MAXIMUM_OUTLINE_AREA_RATIO;
}

function measureAgreement(piece: Mask, prior: Probability): number {
  let both = 0;
  let either = 0;

  for (let pixel = 0; pixel < piece.pixels.length; pixel += 1) {
    const isInPiece = piece.pixels[pixel] === 1;
    const isInPrior = (prior.values[pixel] ?? 0) > 0.5;

    both += isInPiece && isInPrior ? 1 : 0;
    either += isInPiece || isInPrior ? 1 : 0;
  }

  return either === 0 ? 0 : both / either;
}

function measureAreaRatio(piece: Mask, prior: Probability): number {
  let pieceArea = 0;
  let priorArea = 0;

  for (let pixel = 0; pixel < piece.pixels.length; pixel += 1) {
    pieceArea += piece.pixels[pixel] === 1 ? 1 : 0;
    priorArea += (prior.values[pixel] ?? 0) > 0.5 ? 1 : 0;
  }

  return priorArea === 0 ? Number.POSITIVE_INFINITY : pieceArea / priorArea;
}

function measureExtent({ width, pixels }: Mask): Extent {
  const extent = { left: Infinity, top: Infinity, right: 0, bottom: 0, area: 0 };

  for (const [pixel, filled] of pixels.entries()) {
    if (filled === 0) {
      continue;
    }

    const x = pixel % width;
    const y = Math.floor(pixel / width);

    extent.left = Math.min(extent.left, x);
    extent.top = Math.min(extent.top, y);
    extent.right = Math.max(extent.right, x + 1);
    extent.bottom = Math.max(extent.bottom, y + 1);
    extent.area += 1;
  }

  return extent;
}
