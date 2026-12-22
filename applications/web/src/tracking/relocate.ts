import type { Drawing } from "@ovr/contracts/overlay/drawing";
import { OVERLAY_CAPTURE_WIDTH_IN_PIXELS } from "@ovr/contracts/overlay/limits";
import type { PointFound } from "@ovr/contracts/point/schema";

import { normalizedBox, normalizedPoint } from "@/overlay/batch";
import { encodeImage } from "@/overlay/encode";
import { normalizeTarget } from "@/overlay/targets";
import type { Relocation, RelocationDependencies } from "@/tracking/schema";

function listLabels(drawing: Drawing): string[] {
  return drawing.kind === "arrow" ? [drawing.target, drawing.toTarget] : [drawing.target];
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
      return target.box === undefined ? null : { ...drawing, box: normalizedBox(target.box) };
    case "arrow": {
      const end = points.get(normalizeTarget(drawing.toTarget));

      return end === undefined
        ? null
        : { ...drawing, from: normalizedPoint(target.point), to: normalizedPoint(end.point) };
    }
    case "figure":
    case "diagram":
      return null;
  }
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
  const response = await dependencies.findPoints({
    provider: dependencies.provider,
    apiKey: dependencies.apiKey,
    image: base64,
    labels: listLabels(drawing),
  });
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
