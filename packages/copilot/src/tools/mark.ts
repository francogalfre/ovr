import type { Drawing, DrawingStore } from "@ovr/contracts/overlay/drawing";
import type { NormalizedPoint } from "@ovr/contracts/overlay/schema";
import type { ProblemRegion } from "@ovr/live/check/schema";
import { normalizedBox, normalizedPoint } from "@ovr/drawing/overlay/batch";
import { projectPoint } from "@ovr/drawing/overlay/project";
import type { ProblemMarkRequest, ProblemView } from "@ovr/copilot/tools/schema";

const CHECK_MARK_PREFIX = "step-check-";

const UNNAMED_PROBLEM_TARGET = "problem";

export function removeCheckMarks(drawingStore: DrawingStore): void {
  for (const { drawing } of drawingStore.getDrawings()) {
    if (drawing.id.startsWith(CHECK_MARK_PREFIX)) {
      drawingStore.removeDrawing(drawing.id);
    }
  }
}

export function isProblemVisible(
  region: ProblemRegion,
  { readViewport, isMirrored }: ProblemView,
): boolean {
  const { displaySize, videoSize } = readViewport();
  const projection = { canvasSize: displaySize, videoSize, isMirrored };
  const { x, y } = projectPoint(findRegionCenter(region), projection);

  return x >= 0 && x <= displaySize.width && y >= 0 && y <= displaySize.height;
}

export function markProblem(request: ProblemMarkRequest): void {
  const { drawingStore, reference } = request;

  for (const drawing of buildProblemDrawings(request)) {
    drawingStore.addDrawing(drawing, reference);
    drawingStore.keepDrawing(drawing.id);
  }
}

function findRegionCenter(region: ProblemRegion): NormalizedPoint {
  if (region.kind === "point") {
    return normalizedPoint(region.point);
  }

  const { x, y, width, height } = normalizedBox(region.box);

  return { x: x + width / 2, y: y + height / 2 };
}

function buildProblemDrawings({ callId, region, label }: ProblemMarkRequest): Drawing[] {
  const id = `${CHECK_MARK_PREFIX}${callId}`;
  const shared = { style: "error", target: label || UNNAMED_PROBLEM_TARGET } as const;

  if (region.kind === "box") {
    const box = { ...shared, id, kind: "box", box: normalizedBox(region.box) } as const;

    return [label === "" ? box : { ...box, text: label }];
  }

  const center = normalizedPoint(region.point);
  const ring: Drawing = { ...shared, id, kind: "ring", center };

  if (label === "") {
    return [ring];
  }

  return [ring, { ...shared, id: `${id}-label`, kind: "label", point: center, text: label }];
}
