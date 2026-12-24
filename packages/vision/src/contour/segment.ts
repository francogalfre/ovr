import { cutGraph } from "@ovr/vision/contour/flow";
import {
  BOX_SLACK_RATIO,
  CERTAIN_CAPACITY,
  COMPONENT_COUNT,
  MINIMUM_POINT_RADIUS_IN_PIXELS,
  POINT_RADIUS_RATIO,
} from "@ovr/vision/contour/limits";
import { buildLinks } from "@ovr/vision/contour/links";
import { fitColorModels, measureCost } from "@ovr/vision/contour/mixture";
import { weighModel } from "@ovr/vision/contour/prior";
import type { Mask, Rectangle, SegmentRequest } from "@ovr/vision/contour/schema";
import { CERTAIN_INSIDE, CERTAIN_OUTSIDE } from "@ovr/vision/contour/trimap";

export function segmentObject(request: SegmentRequest): Mask | null {
  const { image, box, trimap = null } = request;
  const { width, height } = image;
  const pixels = Array.from({ length: width * height }, (_value, pixel) => pixel);
  const isSample = (pixel: number): boolean =>
    trimap === null ? isInside(box, pixel, width) : trimap[pixel] === CERTAIN_INSIDE;
  const isRest = (pixel: number): boolean =>
    trimap === null ? !isInside(box, pixel, width) : trimap[pixel] === CERTAIN_OUTSIDE;
  const inside = pixels.filter(isSample);
  const outside = pixels.filter(isRest);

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
  { image, box, point, prior = null, trimap = null }: SegmentRequest,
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
    const isAtPoint = (x - point.x) ** 2 + (y - point.y) ** 2 <= radius ** 2;

    if (trimap === null ? isAtPoint : trimap[pixel] === CERTAIN_INSIDE) {
      return CERTAIN_CAPACITY;
    }

    if (
      trimap === null ? !isInside(allowed, pixel, image.width) : trimap[pixel] === CERTAIN_OUTSIDE
    ) {
      return -CERTAIN_CAPACITY;
    }

    const color = measureCost(background, image, pixel) - measureCost(foreground, image, pixel);

    return color + weighModel(prior, pixel);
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
