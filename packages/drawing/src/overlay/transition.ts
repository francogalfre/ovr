import type { BoxDrawing, Drawing, DrawingEntry } from "@ovr/contracts/overlay/drawing";
import type { NormalizedBox, NormalizedPoint } from "@ovr/contracts/overlay/schema";

import { swingBox } from "@ovr/drawing/overlay/swing";

export function changeVisibility(
  entry: DrawingEntry,
  isVisible: boolean,
  nowInMilliseconds: number,
): DrawingEntry {
  if (entry.isVisible === isVisible) {
    return entry;
  }

  return { ...entry, isVisible, visibilityChangedAtInMilliseconds: nowInMilliseconds };
}

export function replaceDrawing(
  entry: DrawingEntry,
  drawing: Drawing,
  nowInMilliseconds: number,
  shouldMorph: boolean,
): DrawingEntry {
  const visible = changeVisibility(entry, true, nowInMilliseconds);

  if (drawing.kind === "box") {
    const swung = swingBox(visible, drawing, nowInMilliseconds);

    return shouldMorph ? morphFromBox(swung, entry.drawing, drawing, nowInMilliseconds) : swung;
  }

  const replaced = { ...visible, drawing };

  if (!shouldMorph || entry.drawing.kind !== "outline" || drawing.kind !== "outline") {
    return replaced;
  }

  if (areRingsEqual(entry.drawing.points, drawing.points)) {
    return replaced;
  }

  return {
    ...replaced,
    morph: { points: entry.drawing.points, startedAtInMilliseconds: nowInMilliseconds },
  };
}

function morphFromBox(
  entry: DrawingEntry,
  previous: Drawing,
  next: BoxDrawing,
  nowInMilliseconds: number,
): DrawingEntry {
  if (previous.kind !== "box") {
    return entry;
  }

  const points = cornersOf(previous.box);

  if (areRingsEqual(points, cornersOf(next.box))) {
    return entry;
  }

  return { ...entry, morph: { points, startedAtInMilliseconds: nowInMilliseconds } };
}

function cornersOf({ x, y, width, height }: NormalizedBox): NormalizedPoint[] {
  return [
    { x, y },
    { x: x + width, y: y + height },
  ];
}

function areRingsEqual(
  first: readonly NormalizedPoint[],
  second: readonly NormalizedPoint[],
): boolean {
  return (
    first.length === second.length &&
    first.every((point, index) => point.x === second[index]?.x && point.y === second[index]?.y)
  );
}
