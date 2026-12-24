import type { NormalizedPoint } from "@ovr/contracts/overlay/schema";
import type { Drawing } from "@ovr/contracts/overlay/drawing";
import { computeBoundsCenter, listAnchorPoints, movePointsTo } from "@ovr/drawing/overlay/polygon";

import { computeFiguresCenter, moveFiguresTo } from "@ovr/vision/tracking/figures";
import type { DrawingTarget, TrackingRole } from "@ovr/vision/tracking/schema";

export function listDrawingTargets(drawing: Drawing): DrawingTarget[] {
  if (drawing.kind === "ring") {
    return [{ id: `${drawing.id}:center`, role: "center", point: drawing.center }];
  }

  if (drawing.kind === "label") {
    return [{ id: `${drawing.id}:center`, role: "center", point: drawing.point }];
  }

  if (drawing.kind === "arrow") {
    const tip: DrawingTarget = { id: `${drawing.id}:to`, role: "to", point: drawing.to };

    return drawing.from === undefined
      ? [tip]
      : [{ id: `${drawing.id}:from`, role: "from", point: drawing.from }, tip];
  }

  if (drawing.kind === "box") {
    return [
      {
        id: `${drawing.id}:center`,
        role: "center",
        point: {
          x: drawing.box.x + drawing.box.width / 2,
          y: drawing.box.y + drawing.box.height / 2,
        },
      },
    ];
  }

  if (drawing.kind === "outline") {
    const point = computeBoundsCenter(drawing.points);
    const patchPoints = listAnchorPoints(drawing.points);

    return [{ id: `${drawing.id}:center`, role: "center", point, patchPoints }];
  }

  if (drawing.kind === "diagram") {
    return [];
  }

  const center = computeFiguresCenter(drawing.figures);

  return center === null ? [] : [{ id: `${drawing.id}:center`, role: "center", point: center }];
}

export function updateDrawingWithTargets(
  drawing: Drawing,
  trackedPoints: ReadonlyMap<TrackingRole, NormalizedPoint>,
): Drawing {
  if (drawing.kind === "ring") {
    const center = trackedPoints.get("center");

    if (center === undefined) {
      return drawing;
    }

    return { ...drawing, center };
  }

  if (drawing.kind === "label") {
    const point = trackedPoints.get("center");

    if (point === undefined) {
      return drawing;
    }

    return { ...drawing, point };
  }

  if (drawing.kind === "arrow") {
    const from = trackedPoints.get("from");
    const to = trackedPoints.get("to");

    if (to === undefined || (drawing.from !== undefined && from === undefined)) {
      return drawing;
    }

    return { ...drawing, to, ...(from && { from }) };
  }

  if (drawing.kind === "box") {
    const center = trackedPoints.get("center");

    if (center === undefined) {
      return drawing;
    }

    return {
      ...drawing,
      box: {
        ...drawing.box,
        x: center.x - drawing.box.width / 2,
        y: center.y - drawing.box.height / 2,
      },
    };
  }

  const center = trackedPoints.get("center");

  if (center === undefined || drawing.kind === "diagram") {
    return drawing;
  }

  if (drawing.kind === "outline") {
    return { ...drawing, points: movePointsTo(drawing.points, center) };
  }

  return { ...drawing, figures: moveFiguresTo(drawing.figures, center) };
}
