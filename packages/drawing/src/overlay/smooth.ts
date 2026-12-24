import type { PixelPoint } from "@ovr/contracts/overlay/schema";

import {
  OUTLINE_GAP_IN_PIXELS,
  OUTLINE_MAXIMUM_SAMPLE_COUNT,
  OUTLINE_MINIMUM_SAMPLE_COUNT,
  OUTLINE_SAMPLE_SPACING_IN_PIXELS,
  OUTLINE_SMOOTHING_PASS_COUNT,
} from "@ovr/drawing/overlay/limits";

function pointAt(points: readonly PixelPoint[], index: number): PixelPoint {
  return points[(index + points.length) % points.length] ?? { x: 0, y: 0 };
}

function measureSides(points: readonly PixelPoint[]): number[] {
  return points.map((point, index) => {
    const next = pointAt(points, index + 1);

    return Math.hypot(next.x - point.x, next.y - point.y);
  });
}

function resample(points: readonly PixelPoint[]): PixelPoint[] {
  const sides = measureSides(points);
  const perimeter = sides.reduce((sum, side) => sum + side, 0);
  const count = Math.min(
    OUTLINE_MAXIMUM_SAMPLE_COUNT,
    Math.max(
      OUTLINE_MINIMUM_SAMPLE_COUNT,
      Math.round(perimeter / OUTLINE_SAMPLE_SPACING_IN_PIXELS),
    ),
  );
  let sideIndex = 0;
  let sideStart = 0;

  return Array.from({ length: count }, (_, index) => {
    const distance = (index * perimeter) / count;

    while (sideIndex < sides.length - 1 && distance > sideStart + (sides[sideIndex] ?? 0)) {
      sideStart += sides[sideIndex] ?? 0;
      sideIndex += 1;
    }

    const ratio = (distance - sideStart) / (sides[sideIndex] || 1);
    const from = pointAt(points, sideIndex);
    const to = pointAt(points, sideIndex + 1);

    return { x: from.x + (to.x - from.x) * ratio, y: from.y + (to.y - from.y) * ratio };
  });
}

function soften(points: readonly PixelPoint[]): PixelPoint[] {
  return points.map((point, index) => {
    const previous = pointAt(points, index - 1);
    const next = pointAt(points, index + 1);

    return {
      x: (previous.x + 2 * point.x + next.x) / 4,
      y: (previous.y + 2 * point.y + next.y) / 4,
    };
  });
}

function measureWinding(points: readonly PixelPoint[]): number {
  const doubledArea = points.reduce((sum, point, index) => {
    const next = pointAt(points, index + 1);

    return sum + point.x * next.y - next.x * point.y;
  }, 0);

  return Math.sign(doubledArea);
}

function expand(points: readonly PixelPoint[]): PixelPoint[] {
  const winding = measureWinding(points);

  return points.map((point, index) => {
    const previous = pointAt(points, index - 1);
    const next = pointAt(points, index + 1);
    const length = Math.hypot(next.x - previous.x, next.y - previous.y) || 1;
    const shift = (winding * OUTLINE_GAP_IN_PIXELS) / length;

    return {
      x: point.x + (next.y - previous.y) * shift,
      y: point.y - (next.x - previous.x) * shift,
    };
  });
}

export function smoothContour(points: readonly PixelPoint[]): PixelPoint[] {
  let contour = resample(points);

  for (let pass = 0; pass < OUTLINE_SMOOTHING_PASS_COUNT; pass += 1) {
    contour = soften(contour);
  }

  return expand(contour);
}
