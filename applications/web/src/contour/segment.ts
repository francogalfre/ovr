import { cutGraph } from "@/contour/flow";
import {
  BOX_SLACK_RATIO,
  CERTAIN_CAPACITY,
  COMPONENT_COUNT,
  MINIMUM_POINT_RADIUS_IN_PIXELS,
  POINT_RADIUS_RATIO,
} from "@/contour/limits";
import { buildLinks } from "@/contour/links";
import { fitColorModels, measureCost } from "@/contour/mixture";
import type { Mask, Rectangle, SegmentRequest } from "@/contour/schema";

export function segmentObject(request: SegmentRequest): Mask | null {
  const { image, box } = request;
  const { width, height } = image;
  const pixels = Array.from({ length: width * height }, (_value, pixel) => pixel);
  const inside = pixels.filter((pixel) => isInside(box, pixel, width));
  const outside = pixels.filter((pixel) => !isInside(box, pixel, width));

  if (inside.length < COMPONENT_COUNT || outside.length < COMPONENT_COUNT) {
    return null;
  }

  const terminal = buildTerminals(request, inside, outside);
  const graph = { width, height, capacity: buildLinks(image), terminal };

  return { width, height, pixels: cutGraph(graph) };
}

function isInside(box: Rectangle, pixel: number, width: number): boolean {
  const x = (pixel % width) + 0.5;
  const y = Math.floor(pixel / width) + 0.5;

  return x >= box.left && x < box.right && y >= box.top && y < box.bottom;
}

function buildTerminals(
  { image, box, point }: SegmentRequest,
  inside: readonly number[],
  outside: readonly number[],
): Float32Array {
  const foreground = fitColorModels(image, inside);
  const background = fitColorModels(image, outside);
  const allowed = growBox(box);
  const side = Math.min(box.right - box.left, box.bottom - box.top);
  const radius = Math.max(MINIMUM_POINT_RADIUS_IN_PIXELS, side * POINT_RADIUS_RATIO);

  return new Float32Array(image.width * image.height).map((_value, pixel) => {
    const x = (pixel % image.width) + 0.5;
    const y = Math.floor(pixel / image.width) + 0.5;

    if ((x - point.x) ** 2 + (y - point.y) ** 2 <= radius ** 2) {
      return CERTAIN_CAPACITY;
    }

    if (!isInside(allowed, pixel, image.width)) {
      return -CERTAIN_CAPACITY;
    }

    return measureCost(background, image, pixel) - measureCost(foreground, image, pixel);
  });
}

function growBox(box: Rectangle): Rectangle {
  const horizontal = (box.right - box.left) * BOX_SLACK_RATIO;
  const vertical = (box.bottom - box.top) * BOX_SLACK_RATIO;

  return {
    left: box.left - horizontal,
    top: box.top - vertical,
    right: box.right + horizontal,
    bottom: box.bottom + vertical,
  };
}
