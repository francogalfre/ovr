import type { PixelPoint } from "@ovr/contracts/overlay/schema";

import { BOX_CORNER_RADIUS_IN_PIXELS } from "@ovr/drawing/diagram/limits";
import type { PixelBox } from "@ovr/drawing/overlay/schema";

const SEARCH_STEP_COUNT = 32;

export function findCenter(box: PixelBox): PixelPoint {
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

export function measureDistance(point: PixelPoint, box: PixelBox): number {
  const center = findCenter(box);
  const radius = Math.min(BOX_CORNER_RADIUS_IN_PIXELS, box.width / 2, box.height / 2);
  const x = Math.abs(point.x - center.x) - box.width / 2 + radius;
  const y = Math.abs(point.y - center.y) - box.height / 2 + radius;

  return Math.hypot(Math.max(x, 0), Math.max(y, 0)) + Math.min(Math.max(x, y), 0) - radius;
}

export function interpolate(first: PixelPoint, second: PixelPoint, ratio: number): PixelPoint {
  return {
    x: first.x + (second.x - first.x) * ratio,
    y: first.y + (second.y - first.y) * ratio,
  };
}

export function findBorderPoint(box: PixelBox, toward: PixelPoint): PixelPoint {
  const center = findCenter(box);
  const length = Math.hypot(toward.x - center.x, toward.y - center.y);
  const reach = (box.width + box.height) / Math.max(length, 1);
  const outside = interpolate(center, toward, reach);
  let inner = 0;
  let outer = 1;

  for (let step = 0; step < SEARCH_STEP_COUNT; step += 1) {
    const middle = (inner + outer) / 2;

    if (measureDistance(interpolate(center, outside, middle), box) > 0) {
      outer = middle;
    } else {
      inner = middle;
    }
  }

  return interpolate(center, outside, inner);
}

export function doBoxesOverlap(first: PixelBox, second: PixelBox): boolean {
  return (
    first.x < second.x + second.width &&
    second.x < first.x + first.width &&
    first.y < second.y + second.height &&
    second.y < first.y + first.height
  );
}

export function isBoxInside(box: PixelBox, area: PixelBox): boolean {
  return (
    box.x >= area.x &&
    box.y >= area.y &&
    box.x + box.width <= area.x + area.width &&
    box.y + box.height <= area.y + area.height
  );
}
