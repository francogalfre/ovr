import type { ArrowDrawing, Drawing, OutlineDrawing } from "@ovr/contracts/overlay/drawing";
import { OVERLAY_CAPTURE_WIDTH_IN_PIXELS } from "@ovr/contracts/overlay/limits";
import type { PointFound } from "@ovr/contracts/point/schema";
import { normalizedBox, normalizedPoint } from "@ovr/drawing/overlay/batch";
import { encodeImage } from "@ovr/drawing/overlay/encode";
import type { OverlayPointRequest } from "@ovr/drawing/overlay/schema";
import { normalizeTarget } from "@ovr/drawing/overlay/targets";

import type { Relocation, RelocationDependencies } from "@ovr/vision/tracking/schema";

function listLabels(drawing: Drawing): string[] {
  return drawing.kind === "arrow" && drawing.toTarget !== undefined
    ? [drawing.target, drawing.toTarget]
    : [drawing.target];
}

function placeDrawing(drawing: Drawing, found: readonly PointFound[]): Drawing | null {
  const points = new Map(found.map((point) => [normalizeTarget(point.label), point]));
  const target = points.get(normalizeTarget(drawing.target));

  if (target === undefined) {
    return null;
  }

  switch (drawing.kind) {
    case "ring":
      return { ...drawing, center: normalizedPoint(target.point) };
    case "label":
      return { ...drawing, point: normalizedPoint(target.point) };
    case "box":
      return target.box === undefined
        ? null
        : { ...drawing, turn: 0, box: normalizedBox(target.box) };
    case "outline":
      return placeOutline(drawing, target);
    case "arrow":
      return placeArrowDrawing(drawing, target, points);
    case "figure":
    case "diagram":
      return null;
  }
}

function placeArrowDrawing(
  drawing: ArrowDrawing,
  target: PointFound,
  points: ReadonlyMap<string, PointFound>,
): Drawing | null {
  const { toTarget } = drawing;
  const isPointer = toTarget === undefined;
  const tip = isPointer ? target : points.get(normalizeTarget(toTarget));

  if (tip === undefined) {
    return null;
  }

  return {
    ...drawing,
    to: normalizedPoint(tip.point),
    ...(tip.box && { tipBox: normalizedBox(tip.box) }),
    ...(!isPointer && { from: normalizedPoint(target.point) }),
  };
}

function placeOutline(drawing: OutlineDrawing, target: PointFound): Drawing | null {
  if (target["outline"] !== undefined) {
    return { ...drawing, points: target["outline"].map(normalizedPoint) };
  }

  if (target.box === undefined) {
    return null;
  }

  const { points: _lostPoints, ...shared } = drawing;

  return { ...shared, kind: "box", box: normalizedBox(target.box), canBecomeOutline: true };
}

function buildLookup(
  drawing: Drawing,
  image: string,
  dependencies: RelocationDependencies,
): OverlayPointRequest {
  const labels = listLabels(drawing);
  const request = {
    provider: dependencies.provider,
    apiKey: dependencies.apiKey,
    image,
    labels,
  };

  return drawing.kind === "outline" ? { ...request, outlineLabels: labels } : request;
}

async function findRelocation(
  drawing: Drawing,
  dependencies: RelocationDependencies,
): Promise<Relocation | null> {
  const reference = dependencies.captureReference();

  if (reference === null) {
    return null;
  }

  const image = await dependencies.capture(OVERLAY_CAPTURE_WIDTH_IN_PIXELS);
  const { base64 } = await encodeImage(image);
  const response = await dependencies.findPoints(buildLookup(drawing, base64, dependencies));
  const placed = placeDrawing(drawing, response.found);

  return placed === null ? null : { drawing: placed, reference };
}

export function createRelocation(
  dependencies: RelocationDependencies,
): (drawing: Drawing) => Promise<Relocation | null> {
  return async function relocate(drawing) {
    try {
      return await findRelocation(drawing, dependencies);
    } catch {
      dependencies.logger.warn("tracking.relocation.failed", { drawingId: drawing.id });

      return null;
    }
  };
}
