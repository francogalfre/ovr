import type { DrawingEntry } from "@ovr/contracts/overlay/drawing";

import {
  LABEL_HEIGHT_IN_PIXELS,
  LABEL_OFFSET_ABOVE_POINT_IN_PIXELS,
} from "@ovr/drawing/overlay/limits";
import { projectPoint, projectRadius } from "@ovr/drawing/overlay/project";
import type { ProjectionRequest } from "@ovr/drawing/overlay/schema";
import type { Solid, SolidBox } from "@ovr/drawing/solid/schema";

export function computeSolidBox(
  { drawing }: DrawingEntry,
  solid: Solid,
  projection: ProjectionRequest,
): SolidBox | null {
  if (solid.anchor.kind === "point" && drawing.kind === "label") {
    const { width, height } = projection.canvasSize;
    const sideInPixels = Math.min(width, height) * solid.anchor.sideRatio * (drawing.scale ?? 1);
    const point = projectPoint(drawing.point, projection);
    const labelTop = point.y - LABEL_OFFSET_ABOVE_POINT_IN_PIXELS - LABEL_HEIGHT_IN_PIXELS / 2;
    const y = Math.max(labelTop - sideInPixels / 2, sideInPixels / 2);

    return { center: { x: point.x, y }, sideInPixels };
  }

  const figure = drawing.kind === "figure" ? drawing.figures[0] : undefined;

  if (figure?.kind !== "sketch") {
    return null;
  }

  return {
    center: projectPoint(figure.center, projection),
    sideInPixels: projectRadius(figure.size, projection),
  };
}
