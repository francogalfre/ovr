import type { PixelPoint, PixelSize } from "@ovr/contracts/overlay/schema";

import {
  CORNER_ARM_MINIMUM_IN_PIXELS,
  CORNER_SCREEN_MARGIN_IN_PIXELS,
} from "@ovr/drawing/overlay/limits";
import type { CornerPin, CornerStyle, PinnedCorner, PixelBox } from "@ovr/drawing/overlay/schema";
import { turnPoint } from "@ovr/drawing/overlay/turn";

const MINIMUM_CLIPPED_SIDE_IN_PIXELS = 2 * CORNER_ARM_MINIMUM_IN_PIXELS;

export function findVisiblePart(box: PixelBox, turn: number, canvas: PixelSize): PixelBox | null {
  if (!isOnScreen(box, turn, canvas)) {
    return null;
  }

  const margin = CORNER_SCREEN_MARGIN_IN_PIXELS;
  const left = Math.max(box.x, margin);
  const top = Math.max(box.y, margin);
  const right = Math.min(box.x + box.width, canvas.width - margin);
  const bottom = Math.min(box.y + box.height, canvas.height - margin);
  const isWhole =
    left === box.x && top === box.y && right === box.x + box.width && bottom === box.y + box.height;
  const isSliver =
    right - left < MINIMUM_CLIPPED_SIDE_IN_PIXELS || bottom - top < MINIMUM_CLIPPED_SIDE_IN_PIXELS;

  if (!isWhole && isSliver) {
    return null;
  }

  return { x: left, y: top, width: right - left, height: bottom - top };
}

export function keepInside(
  corner: CornerPin,
  { armLength }: CornerStyle,
  place: (point: PixelPoint) => PixelPoint,
  canvas: PixelSize,
): PinnedCorner {
  const extent = [
    corner,
    { x: corner.x + corner.horizontalDirection * armLength, y: corner.y },
    { x: corner.x, y: corner.y + corner.verticalDirection * armLength },
  ].map(place);
  const shiftX = measureShift(
    extent.map((point) => point.x),
    canvas.width,
  );
  const shiftY = measureShift(
    extent.map((point) => point.y),
    canvas.height,
  );
  const placed = (point: PixelPoint): PixelPoint => {
    const turned = place(point);

    return { x: turned.x + shiftX, y: turned.y + shiftY };
  };

  return { corner, placed };
}

function measureShift(positions: readonly number[], length: number): number {
  const low = CORNER_SCREEN_MARGIN_IN_PIXELS - Math.min(...positions);
  const high = length - CORNER_SCREEN_MARGIN_IN_PIXELS - Math.max(...positions);

  return Math.min(Math.max(0, low), high);
}

function isOnScreen(box: PixelBox, turn: number, canvas: PixelSize): boolean {
  const center = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const corners = [
    { x: box.x, y: box.y },
    { x: box.x + box.width, y: box.y },
    { x: box.x + box.width, y: box.y + box.height },
    { x: box.x, y: box.y + box.height },
  ].map((point) => turnPoint(point, center, turn));
  const xs = corners.map((point) => point.x);
  const ys = corners.map((point) => point.y);

  return (
    Math.max(...xs) > 0 &&
    Math.min(...xs) < canvas.width &&
    Math.max(...ys) > 0 &&
    Math.min(...ys) < canvas.height
  );
}
