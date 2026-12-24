import type { BoxDrawing, OutlineDrawing, OutlineMorph } from "@ovr/contracts/overlay/drawing";
import type { NormalizedPoint } from "@ovr/contracts/overlay/schema";

import { OUTLINE_MORPH_IN_MILLISECONDS } from "@ovr/drawing/overlay/limits";

function pointAt(points: readonly NormalizedPoint[], index: number): NormalizedPoint {
  return points[(index + points.length) % points.length] ?? { x: 0, y: 0 };
}

function measureSides(points: readonly NormalizedPoint[]): number[] {
  return points.map((point, index) => {
    const next = pointAt(points, index + 1);

    return Math.hypot(next.x - point.x, next.y - point.y);
  });
}

export function resampleRing(points: readonly NormalizedPoint[], count: number): NormalizedPoint[] {
  const sides = measureSides(points);
  const perimeter = sides.reduce((sum, side) => sum + side, 0);

  if (perimeter === 0) {
    const first = pointAt(points, 0);

    return Array.from({ length: count }, () => ({ ...first }));
  }

  let sideIndex = 0;
  let sideStart = 0;

  return Array.from({ length: count }, (_value, index) => {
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

function measureWinding(points: readonly NormalizedPoint[]): number {
  const doubledArea = points.reduce((sum, point, index) => {
    const next = pointAt(points, index + 1);

    return sum + point.x * next.y - next.x * point.y;
  }, 0);

  return Math.sign(doubledArea);
}

function measureShiftDistance(
  from: readonly NormalizedPoint[],
  to: readonly NormalizedPoint[],
  shift: number,
): number {
  return from.reduce((sum, point, index) => {
    const target = to[(index + shift) % to.length] ?? point;

    return sum + (target.x - point.x) ** 2 + (target.y - point.y) ** 2;
  }, 0);
}

function findClosestShift(
  from: readonly NormalizedPoint[],
  to: readonly NormalizedPoint[],
): number {
  let bestShift = 0;
  let bestDistance = Number.POSITIVE_INFINITY;

  for (let shift = 0; shift < to.length; shift += 1) {
    const distance = measureShiftDistance(from, to, shift);

    if (distance < bestDistance) {
      bestShift = shift;
      bestDistance = distance;
    }
  }

  return bestShift;
}

function alignRing(
  from: readonly NormalizedPoint[],
  to: readonly NormalizedPoint[],
): NormalizedPoint[] {
  const oriented = measureWinding(from) === measureWinding(to) ? [...to] : to.toReversed();
  const shift = findClosestShift(from, oriented);

  return from.map((_point, index) => pointAt(oriented, index + shift));
}

function ease(progress: number): number {
  return progress * progress * (3 - 2 * progress);
}

function interpolate(
  from: readonly NormalizedPoint[],
  to: readonly NormalizedPoint[],
  progress: number,
): NormalizedPoint[] {
  return from.map((point, index) => {
    const target = to[index] ?? point;

    return {
      x: point.x + (target.x - point.x) * progress,
      y: point.y + (target.y - point.y) * progress,
    };
  });
}

export function morphOutline(
  drawing: OutlineDrawing,
  morph: OutlineMorph,
  nowInMilliseconds: number,
  prefersReducedMotion: boolean,
): OutlineDrawing {
  if (prefersReducedMotion) {
    return drawing;
  }

  const elapsedInMilliseconds = nowInMilliseconds - morph.startedAtInMilliseconds;

  if (elapsedInMilliseconds >= OUTLINE_MORPH_IN_MILLISECONDS) {
    return drawing;
  }

  if (elapsedInMilliseconds <= 0) {
    return { ...drawing, points: morph.points };
  }

  const count = Math.max(morph.points.length, drawing.points.length);

  if (count === 0) {
    return drawing;
  }

  const from = resampleRing(morph.points, count);
  const to = alignRing(from, resampleRing(drawing.points, count));
  const progress = ease(elapsedInMilliseconds / OUTLINE_MORPH_IN_MILLISECONDS);

  return { ...drawing, points: interpolate(from, to, progress) };
}

export function morphBox(
  drawing: BoxDrawing,
  morph: OutlineMorph,
  nowInMilliseconds: number,
  prefersReducedMotion: boolean,
): BoxDrawing {
  const elapsedInMilliseconds = nowInMilliseconds - morph.startedAtInMilliseconds;
  const [first, last] = morph.points;
  const isOver = elapsedInMilliseconds >= OUTLINE_MORPH_IN_MILLISECONDS;

  if (prefersReducedMotion || isOver || first === undefined || last === undefined) {
    return drawing;
  }

  const progress = ease(Math.max(elapsedInMilliseconds / OUTLINE_MORPH_IN_MILLISECONDS, 0));
  const { x, y, width, height } = drawing.box;
  const [start, end] = interpolate(
    [first, last],
    [
      { x, y },
      { x: x + width, y: y + height },
    ],
    progress,
  );

  if (start === undefined || end === undefined) {
    return drawing;
  }

  const box = { x: start.x, y: start.y, width: end.x - start.x, height: end.y - start.y };

  return { ...drawing, box };
}
