import type {
  ArrowOverlayItem,
  BoxOverlayItem,
  LabelOverlayItem,
  NormalizedBox,
  NormalizedPoint,
  OutlineOverlayItem,
  OverlayItem,
  RingOverlayItem,
} from "@ovr/contracts/overlay/schema";
import type {
  ArrowDrawing,
  BoxDrawing,
  Drawing,
  FigureDrawing,
  LabelDrawing,
  OutlineDrawing,
  RingDrawing,
} from "@ovr/contracts/overlay/drawing";
import type { Figure } from "@ovr/contracts/overlay/figures";
import type { Box, Coordinates, PointFound } from "@ovr/contracts/point/schema";

import type { OverlayDrawingBatch } from "@ovr/drawing/overlay/schema";
import { FREEFORM_TARGET } from "@ovr/drawing/overlay/limits";
import { addTarget, normalizeTarget } from "@ovr/drawing/overlay/targets";

export function buildDrawingBatch(
  toolCallId: string,
  items: readonly OverlayItem[],
  points: ReadonlyMap<string, PointFound>,
  figures: readonly Figure[],
): OverlayDrawingBatch {
  const itemDrawings = items.flatMap((item, index) => {
    const drawing = buildDrawing(toolCallId, item, index, points);

    if (drawing === null) {
      return [];
    }

    return [item.color === undefined ? drawing : { ...drawing, color: item.color }];
  });
  const figureDrawings =
    figures.length === 0 ? [] : [buildFigureDrawing(toolCallId, items.length, figures)];

  return {
    drawings: [...itemDrawings, ...figureDrawings],
    missing: missingTargets(items, points),
  };
}

function missingTargets(
  items: readonly OverlayItem[],
  points: ReadonlyMap<string, PointFound>,
): string[] {
  const missing = new Map<string, string>();

  for (const item of items) {
    const end = readArrowEnd(item);
    const targets = end === null ? [item.target] : [item.target, end];

    for (const target of targets) {
      const found = findPoint(points, target);

      if (found === null || !canDraw(item, found)) {
        addTarget(missing, target);
      }
    }
  }

  return [...missing.values()];
}

function canDraw(item: OverlayItem, found: PointFound): boolean {
  if (item.kind === "box") {
    return found.box !== undefined;
  }

  return item.kind !== "outline" || found.box !== undefined || found["outline"] !== undefined;
}

function buildDrawing(
  toolCallId: string,
  item: OverlayItem,
  index: number,
  points: ReadonlyMap<string, PointFound>,
): Drawing | null {
  const id = `${toolCallId}-${item.kind}-${index + 1}`;

  switch (item.kind) {
    case "ring": {
      const found = findPoint(points, item.target);

      return found === null ? null : buildRingDrawing(id, item, found);
    }
    case "arrow":
      return buildArrow(id, item, points);
    case "box": {
      const found = findPoint(points, item.target);

      return found?.box === undefined ? null : buildBoxDrawing(id, item, found.box);
    }
    case "outline": {
      const found = findPoint(points, item.target);

      return found === null ? null : buildOutlineDrawing(id, item, found);
    }
    case "label": {
      const found = findPoint(points, item.target);

      return found === null ? null : buildLabelDrawing(id, item, found);
    }
  }
}

function findPoint(points: ReadonlyMap<string, PointFound>, target: string): PointFound | null {
  return points.get(normalizeTarget(target)) ?? null;
}

function buildRingDrawing(id: string, item: RingOverlayItem, found: PointFound): RingDrawing {
  return {
    id,
    kind: "ring",
    style: item.style,
    target: item.target,
    center: normalizedPoint(found.point),
  };
}

function readArrowEnd(item: OverlayItem): string | null {
  if (item.kind !== "arrow" || item.to === undefined) {
    return null;
  }

  return normalizeTarget(item.to) === normalizeTarget(item.target) ? null : item.to;
}

function buildArrow(
  id: string,
  item: ArrowOverlayItem,
  points: ReadonlyMap<string, PointFound>,
): ArrowDrawing | null {
  const shared = { id, kind: "arrow", style: item.style, target: item.target } as const;
  const end = readArrowEnd(item);
  const start = findPoint(points, item.target);
  const tip = end === null ? start : findPoint(points, end);

  if (start === null || tip === null) {
    return null;
  }

  const drawing = {
    ...shared,
    to: normalizedPoint(tip.point),
    ...(tip.box && { tipBox: normalizedBox(tip.box) }),
  };

  return end === null ? drawing : { ...drawing, toTarget: end, from: normalizedPoint(start.point) };
}

function buildBoxDrawing(id: string, item: BoxOverlayItem, box: Box): BoxDrawing {
  return {
    id,
    kind: "box",
    style: item.style,
    target: item.target,
    box: normalizedBox(box),
    ...(item.text && { text: item.text }),
  };
}

function buildOutlineDrawing(
  id: string,
  item: OutlineOverlayItem,
  found: PointFound,
): OutlineDrawing | BoxDrawing | null {
  const shared = { id, style: item.style, target: item.target };
  const label = item.text ? { text: item.text } : {};

  if (found["outline"] !== undefined) {
    return { ...shared, ...label, kind: "outline", points: found["outline"].map(normalizedPoint) };
  }

  return found.box === undefined
    ? null
    : {
        ...shared,
        ...label,
        kind: "box",
        box: normalizedBox(found.box),
        canBecomeOutline: true,
      };
}

function buildLabelDrawing(id: string, item: LabelOverlayItem, found: PointFound): LabelDrawing {
  return {
    id,
    kind: "label",
    style: item.style,
    target: item.target,
    point: normalizedPoint(found.point),
    text: item.text,
  };
}

function buildFigureDrawing(
  toolCallId: string,
  itemCount: number,
  figures: readonly Figure[],
): FigureDrawing {
  return {
    id: `${toolCallId}-figure-${itemCount + 1}`,
    kind: "figure",
    style: "normal",
    target: FREEFORM_TARGET,
    figures,
  };
}

export function normalizedPoint([y, x]: Coordinates): NormalizedPoint {
  return { x, y };
}

export function normalizedBox([top, left, bottom, right]: Box): NormalizedBox {
  return { x: left, y: top, width: right - left, height: bottom - top };
}
