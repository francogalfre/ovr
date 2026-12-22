import type {
  ArrowOverlayItem,
  BoxOverlayItem,
  LabelOverlayItem,
  NormalizedBox,
  NormalizedPoint,
  OverlayItem,
  RingOverlayItem,
} from "@ovr/contracts/overlay/schema";
import type {
  ArrowDrawing,
  BoxDrawing,
  Drawing,
  FigureDrawing,
  LabelDrawing,
  RingDrawing,
} from "@ovr/contracts/overlay/drawing";
import type { Figure } from "@ovr/contracts/overlay/figures";
import type { OverlayDrawingBatch } from "@/overlay/schema";
import { FREEFORM_TARGET } from "@/overlay/limits";
import { addTarget, normalizeTarget } from "@/overlay/targets";
import type { Box, Coordinates, PointFound } from "@ovr/contracts/point/schema";

export function buildDrawingBatch(
  toolCallId: string,
  items: readonly OverlayItem[],
  points: ReadonlyMap<string, PointFound>,
  figures: readonly Figure[],
): OverlayDrawingBatch {
  const itemDrawings = items.flatMap((item, index) => {
    const drawing = buildDrawing(toolCallId, item, index, points);

    return drawing === null ? [] : [drawing];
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
    const targets = item.kind === "arrow" ? [item.target, item.to] : [item.target];

    for (const target of targets) {
      const found = findPoint(points, target);

      if (found === null || (item.kind === "box" && found.box === undefined)) {
        addTarget(missing, target);
      }
    }
  }

  return [...missing.values()];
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
    case "arrow": {
      const from = findPoint(points, item.target);
      const to = findPoint(points, item.to);

      return from === null || to === null ? null : buildArrowDrawing(id, item, from, to);
    }
    case "box": {
      const found = findPoint(points, item.target);

      return found?.box === undefined ? null : buildBoxDrawing(id, item, found.box);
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

function buildArrowDrawing(
  id: string,
  item: ArrowOverlayItem,
  from: PointFound,
  to: PointFound,
): ArrowDrawing {
  return {
    id,
    kind: "arrow",
    style: item.style,
    target: item.target,
    toTarget: item.to,
    from: normalizedPoint(from.point),
    to: normalizedPoint(to.point),
  };
}

function buildBoxDrawing(id: string, item: BoxOverlayItem, box: Box): BoxDrawing {
  return {
    id,
    kind: "box",
    style: item.style,
    target: item.target,
    box: normalizedBox(box),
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
