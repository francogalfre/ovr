import type { Drawing, OutlineDrawing } from "@ovr/contracts/overlay/drawing";
import type { NormalizedBox, NormalizedPoint } from "@ovr/contracts/overlay/schema";
import { COORDINATE_MAXIMUM } from "@ovr/contracts/point/limits";
import type { Box, Coordinates } from "@ovr/contracts/point/schema";

import { MINIMUM_CORRECTION_SIDE } from "@ovr/vision/contour/limits";
import type { OutlineTarget } from "@ovr/vision/contour/schema";

function toCoordinates(point: NormalizedPoint): Coordinates {
  return [point.y, point.x];
}

function readBoxRing(box: NormalizedBox): Coordinates[] {
  const right = box.x + box.width;
  const bottom = box.y + box.height;

  return [
    [box.y, box.x],
    [box.y, right],
    [bottom, right],
    [bottom, box.x],
  ];
}

function readSeedRing(drawing: Drawing): Coordinates[] | null {
  if (drawing.kind === "outline") {
    return drawing.points.map(toCoordinates);
  }

  if (drawing.kind === "box" && drawing.canBecomeOutline === true) {
    return readBoxRing(drawing.box);
  }

  return null;
}

function clampCoordinate(coordinate: number): number {
  return Math.min(COORDINATE_MAXIMUM, Math.max(0, coordinate));
}

function measureBox(ring: readonly Coordinates[]): Box {
  const vertical = ring.map(([y]) => y);
  const horizontal = ring.map(([, x]) => x);

  return [
    clampCoordinate(Math.min(...vertical)),
    clampCoordinate(Math.min(...horizontal)),
    clampCoordinate(Math.max(...vertical)),
    clampCoordinate(Math.max(...horizontal)),
  ];
}

export function buildCorrectionTarget(drawing: Drawing): OutlineTarget | null {
  const seed = readSeedRing(drawing);

  if (seed === null || seed.length < 3) {
    return null;
  }

  const box = measureBox(seed);

  if (box[2] - box[0] < MINIMUM_CORRECTION_SIDE || box[3] - box[1] < MINIMUM_CORRECTION_SIDE) {
    return null;
  }

  const point: Coordinates = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2];

  if (drawing.kind === "box") {
    return { box, point, seed, isBoxSeed: true };
  }

  return { box, point, seed };
}

function toNormalizedPoints(points: readonly Coordinates[]): NormalizedPoint[] {
  return points.map(([y, x]) => ({ x, y }));
}

export function replaceOutline(drawing: Drawing, points: readonly Coordinates[]): Drawing | null {
  if (drawing.kind === "outline") {
    return { ...drawing, points: toNormalizedPoints(points) };
  }

  if (drawing.kind !== "box" || drawing.canBecomeOutline !== true) {
    return null;
  }

  const color = drawing.color === undefined ? {} : { color: drawing.color };
  const text = drawing.text === undefined ? {} : { text: drawing.text };
  const outline: OutlineDrawing = {
    id: drawing.id,
    kind: "outline",
    style: drawing.style,
    target: drawing.target,
    points: toNormalizedPoints(points),
    ...color,
    ...text,
  };

  return outline;
}
