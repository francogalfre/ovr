import {
  BOX_SLACK_RATIO,
  MAXIMUM_EDGE_CONTACT_SHARE,
  MINIMUM_BOX_FILL_RATIO,
  MINIMUM_BOX_SPAN_RATIO,
  MINIMUM_MAIN_PIECE_SHARE,
} from "@/contour/limits";
import type { Mask, Rectangle } from "@/contour/schema";

type Extent = Rectangle & {
  area: number;
  contact: number;
};

export function isDoubtfulCut(mask: Mask, piece: Mask, box: Rectangle): boolean {
  const extent = measureExtent(piece, box);
  const boxWidth = box.right - box.left;
  const boxHeight = box.bottom - box.top;
  const total = mask.pixels.reduce((sum, pixel) => sum + pixel, 0);
  const spanWidth = Math.min(extent.right, box.right) - Math.max(extent.left, box.left);
  const spanHeight = Math.min(extent.bottom, box.bottom) - Math.max(extent.top, box.top);

  return (
    extent.area < total * MINIMUM_MAIN_PIECE_SHARE ||
    extent.area < boxWidth * boxHeight * MINIMUM_BOX_FILL_RATIO ||
    spanWidth < boxWidth * MINIMUM_BOX_SPAN_RATIO ||
    spanHeight < boxHeight * MINIMUM_BOX_SPAN_RATIO ||
    extent.contact > 2 * (boxWidth + boxHeight) * MAXIMUM_EDGE_CONTACT_SHARE
  );
}

function measureExtent({ width, pixels }: Mask, box: Rectangle): Extent {
  const horizontal = (box.right - box.left) * BOX_SLACK_RATIO;
  const vertical = (box.bottom - box.top) * BOX_SLACK_RATIO;
  const extent = { left: Infinity, top: Infinity, right: 0, bottom: 0, area: 0, contact: 0 };

  for (const [pixel, filled] of pixels.entries()) {
    if (filled === 0) {
      continue;
    }

    const x = pixel % width;
    const y = Math.floor(pixel / width);
    const isAtLimit =
      x - 1 < box.left - horizontal ||
      x + 2 > box.right + horizontal ||
      y - 1 < box.top - vertical ||
      y + 2 > box.bottom + vertical;

    extent.left = Math.min(extent.left, x);
    extent.top = Math.min(extent.top, y);
    extent.right = Math.max(extent.right, x + 1);
    extent.bottom = Math.max(extent.bottom, y + 1);
    extent.area += 1;
    extent.contact += isAtLimit ? 1 : 0;
  }

  return extent;
}
